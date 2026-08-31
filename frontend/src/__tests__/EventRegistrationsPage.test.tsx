import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";

var mockRouterPush;
var mockRouterReplace;

vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>("next/navigation");
  return {
    ...actual,
    useRouter: () => ({
      ...actual.useRouter(),
      push: mockRouterPush || (mockRouterPush = vi.fn()),
      replace: mockRouterReplace || (mockRouterReplace = vi.fn()),
    }),
    useParams: () => ({ id: "evt-123" }),
  };
});

var mockGetSession;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return { ...actual, getSession: mockGetSession || (mockGetSession = vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }))) };
});

var mockAdminEvent;
var mockEventRegistrations;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    adminEvent: (...args: any[]) => mockAdminEvent(...args),
    eventRegistrations: (...args: any[]) => mockEventRegistrations(...args),
  },
}));

vi.mock("@/lib/toast", () => ({
  toast: {
    success: vi.fn(),
    error: mockToastError || (mockToastError = vi.fn()),
    info: vi.fn(),
  },
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockRouterReplace = mockRouterReplace || vi.fn();
  mockGetSession = mockGetSession || vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }));
  mockAdminEvent = mockAdminEvent || vi.fn();
  mockEventRegistrations = mockEventRegistrations || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetSession.mockReset();
  mockAdminEvent.mockReset();
  mockEventRegistrations.mockReset();
  mockToastError.mockReset();
});

import EventRegistrationsPage from "../../app/admin/events/[id]/registrations/page";

describe("EventRegistrationsPage", () => {
  const mockEvent = {
    id: "evt-123",
    title: "Summer Music Festival",
    eventDate: "2028-06-15",
  };

  const mockRegistrations = [
    {
      registrationId: "reg-1",
      ticketReference: "TKT-001",
      memberId: "RIC-2024-0001",
      memberType: "INDIAN",
      quantity: 2,
      totalAmount: 1000,
      paymentStatus: "CONFIRMED",
      paymentPreference: "ONLINE",
      isCheckedIn: true,
      checkedInAt: "2028-06-15T17:30:00",
      bookedAt: "2028-05-01T10:00:00",
    },
    {
      registrationId: "reg-2",
      ticketReference: "TKT-002",
      memberId: "RIC-2024-0002",
      memberType: "OVERSEAS",
      quantity: 1,
      totalAmount: 500,
      paymentStatus: "PAY_AT_GATE",
      paymentPreference: "PAY_AT_GATE",
      isCheckedIn: false,
      checkedInAt: null,
      bookedAt: "2028-05-02T11:00:00",
    },
  ];

  it("redirects to login when not authenticated", () => {
    mockGetSession.mockReturnValueOnce(null);
    render(<EventRegistrationsPage />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("shows loading state initially", () => {
    mockAdminEvent.mockReturnValueOnce(new Promise(() => {}));
    mockEventRegistrations.mockReturnValueOnce(new Promise(() => {}));
    render(<EventRegistrationsPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("loads and displays event title", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("Registrations — Summer Music Festival")).toBeInTheDocument();
    });
  });

  it("displays registrations table with correct data", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("TKT-001")).toBeInTheDocument();
    });

    expect(screen.getByText("RIC-2024-0001")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("₹1000.00")).toBeInTheDocument();
  });

  it("shows check-in status", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("Yes")).toBeInTheDocument();
    });

    expect(screen.getByText("No")).toBeInTheDocument();
  });

  it("shows payment status badges", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
    });

    expect(screen.getByText("PAY AT GATE")).toBeInTheDocument();
  });

  it("shows summary stats", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("2 registrations · 3 total tickets")).toBeInTheDocument();
    });
  });

  it("filters registrations by search query", async () => {
    const user = userEvent.setup();
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("TKT-001")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search by ticket reference or member ID");
    await user.type(searchInput, "TKT-002");

    await waitFor(() => {
      expect(screen.queryByText("TKT-001")).not.toBeInTheDocument();
    });

    expect(screen.getByText("TKT-002")).toBeInTheDocument();
  });

  it("shows empty state when no registrations", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce([]);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("No registrations found for this event.")).toBeInTheDocument();
    });
  });

  it("shows error toast when API fails", async () => {
    mockAdminEvent.mockRejectedValueOnce(new Error("Failed to load"));
    mockEventRegistrations.mockRejectedValueOnce(new Error("Failed to load"));
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Failed to load");
    });
  });

  it("shows no matches message when search has no results", async () => {
    const user = userEvent.setup();
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("TKT-001")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search by ticket reference or member ID");
    await user.type(searchInput, "NONEXISTENT");

    await waitFor(() => {
      expect(screen.getByText("No registrations match your search.")).toBeInTheDocument();
    });
  });

  it("has back to dashboard link", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventRegistrations.mockResolvedValueOnce(mockRegistrations);
    render(<EventRegistrationsPage />);

    await waitFor(() => {
      expect(screen.getByText("Back to Dashboard")).toBeInTheDocument();
    });
  });
});

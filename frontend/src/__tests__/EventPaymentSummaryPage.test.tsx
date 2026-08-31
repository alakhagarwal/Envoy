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
var mockEventPaymentSummary;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    adminEvent: (...args: any[]) => mockAdminEvent(...args),
    eventPaymentSummary: (...args: any[]) => mockEventPaymentSummary(...args),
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
  mockEventPaymentSummary = mockEventPaymentSummary || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetSession.mockReset();
  mockAdminEvent.mockReset();
  mockEventPaymentSummary.mockReset();
  mockToastError.mockReset();
});

import EventPaymentSummaryPage from "../../app/admin/events/[id]/summary/page";

describe("EventPaymentSummaryPage", () => {
  const mockEvent = {
    id: "evt-123",
    title: "Summer Music Festival",
    eventDate: "2028-06-15",
  };

  const mockSummary = {
    totalCapacity: 200,
    seatsLocked: 150,
    seatsRemaining: 50,
    confirmedCount: 80,
    payAtGateCount: 20,
    freeCount: 10,
    complimentaryCount: 5,
    pendingCount: 25,
    failedCount: 10,
    totalRegistrations: 150,
    checkedInCount: 60,
    notCheckedInCount: 90,
    checkedInTickets: 70,
    notCheckedInTickets: 80,
    totalRevenue: 50000,
    pendingGateCollection: 5000,
    complimentaryWaived: 2000,
  };

  it("redirects to login when not authenticated", () => {
    mockGetSession.mockReturnValueOnce(null);
    render(<EventPaymentSummaryPage />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("shows loading state initially", () => {
    mockAdminEvent.mockReturnValueOnce(new Promise(() => {}));
    mockEventPaymentSummary.mockReturnValueOnce(new Promise(() => {}));
    render(<EventPaymentSummaryPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("loads and displays event title", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Payment Summary — Summer Music Festival")).toBeInTheDocument();
    });
  });

  it("displays capacity section with progress", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Capacity")).toBeInTheDocument();
    });

    expect(screen.getByText("Total Capacity: 200")).toBeInTheDocument();
    expect(screen.getByText("Seats Locked: 150")).toBeInTheDocument();
    expect(screen.getByText("Seats Remaining: 50")).toBeInTheDocument();
  });

  it("shows registration breakdown", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Registration Breakdown")).toBeInTheDocument();
    });

    expect(screen.getByText("80")).toBeInTheDocument(); // confirmed
    expect(screen.getByText("20")).toBeInTheDocument(); // pay at gate
    expect(screen.getByText("10")).toBeInTheDocument(); // free
  });

  it("shows check-in progress", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Check-in Progress")).toBeInTheDocument();
    });

    expect(screen.getByText("60")).toBeInTheDocument(); // checked in
    expect(screen.getByText("90")).toBeInTheDocument(); // not checked in
  });

  it("shows revenue stats", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Revenue")).toBeInTheDocument();
    });

    expect(screen.getByText("₹50000.00")).toBeInTheDocument();
    expect(screen.getByText("₹5000.00")).toBeInTheDocument();
  });

  it("shows error toast when API fails", async () => {
    mockAdminEvent.mockRejectedValueOnce(new Error("API Error"));
    mockEventPaymentSummary.mockRejectedValueOnce(new Error("API Error"));
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("API Error");
    });
  });

  it("shows back to dashboard link", async () => {
    mockAdminEvent.mockResolvedValueOnce(mockEvent);
    mockEventPaymentSummary.mockResolvedValueOnce(mockSummary);
    render(<EventPaymentSummaryPage />);

    await waitFor(() => {
      expect(screen.getByText("Back to Dashboard")).toBeInTheDocument();
    });
  });
});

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
  };
});

var mockGetSession;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return { ...actual, getSession: mockGetSession || (mockGetSession = vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }))) };
});

var mockDashboardStats;
var mockAdminEvents;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    dashboardStats: (...args: any[]) => mockDashboardStats(...args),
    adminEvents: (...args: any[]) => mockAdminEvents(...args),
  },
  displayStatus: vi.fn((event) => event.status || "DRAFT"),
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
  mockDashboardStats = mockDashboardStats || vi.fn();
  mockAdminEvents = mockAdminEvents || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetSession.mockReset();
  mockDashboardStats.mockReset();
  mockAdminEvents.mockReset();
  mockToastError.mockReset();
});

import AdminDashboardPage from "../../app/admin/dashboard/page";

describe("AdminDashboardPage", () => {
  const mockStats = {
    totalEvents: 10,
    publishedEvents: 5,
    upcomingEvents: 3,
    draftEvents: 1,
    completedEvents: 1,
    cancelledEvents: 0,
    totalRegistrations: 150,
    lockedRegistrations: 20,
    totalTicketsSold: 180,
    registrationsThisMonth: 30,
    ticketsSoldThisMonth: 35,
    totalRevenue: 50000,
    pendingGateCollection: 5000,
    complimentaryWaived: 2000,
    revenueThisMonth: 15000,
  };

  const mockEvents = [
    {
      id: "evt-1",
      title: "Summer Music Festival",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      venue: "Central Park",
      status: "PUBLISHED",
      availableCount: 50,
      totalCapacity: 200,
    },
    {
      id: "evt-2",
      title: "Tech Conference",
      eventDate: "2028-07-20",
      startTime: "09:00:00",
      venue: "Convention Center",
      status: "DRAFT",
      availableCount: 0,
      totalCapacity: 100,
    },
  ];

  it("redirects to login when not authenticated", () => {
    mockGetSession.mockReturnValueOnce(null);
    render(<AdminDashboardPage />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("redirects staff to login if not admin", () => {
    mockGetSession.mockReturnValueOnce({ role: "STAFF", name: "Staff", email: "staff@test.com" });
    render(<AdminDashboardPage />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("shows loading state initially", () => {
    mockDashboardStats.mockReturnValueOnce(new Promise(() => {}));
    mockAdminEvents.mockReturnValueOnce(new Promise(() => {}));
    render(<AdminDashboardPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("loads and displays dashboard stats", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
    });

    // Expand stats section
    await userEvent.setup().click(screen.getByText("Events overview"));

    await waitFor(() => {
      expect(screen.getByText("Total Events")).toBeInTheDocument();
    });

    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("displays event list after loading", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    expect(screen.getByText("Tech Conference")).toBeInTheDocument();
  });

  it("shows event status badges", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("PUBLISHED")).toBeInTheDocument();
    });

    expect(screen.getByText("DRAFT")).toBeInTheDocument();
  });

  it("shows event venue and date", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Central Park")).toBeInTheDocument();
    });

    expect(screen.getByText("Convention Center")).toBeInTheDocument();
  });

  it("shows seats information", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Seats: 50 / 200")).toBeInTheDocument();
    });
  });

  it("shows empty state when no events", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce([]);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("No events found")).toBeInTheDocument();
    });
  });

  it("shows error toast when API fails", async () => {
    mockDashboardStats.mockRejectedValueOnce(new Error("API Error"));
    mockAdminEvents.mockRejectedValueOnce(new Error("API Error"));
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("API Error");
    });
  });

  it("filters events by search query", async () => {
    const user = userEvent.setup();
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search events by title");
    await user.type(searchInput, "Tech");

    await waitFor(() => {
      expect(screen.queryByText("Summer Music Festival")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Tech Conference")).toBeInTheDocument();
  });

  it("shows Registrations and Payment Summary links", async () => {
    mockDashboardStats.mockResolvedValueOnce(mockStats);
    mockAdminEvents.mockResolvedValueOnce(mockEvents);
    render(<AdminDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Registrations")).toBeInTheDocument();
    });

    expect(screen.getByText("Payment Summary")).toBeInTheDocument();
  });
});

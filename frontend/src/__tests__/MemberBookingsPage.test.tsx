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

var mockGetMemberSession;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getMemberSession: mockGetMemberSession || (mockGetMemberSession = vi.fn(() => ({
      sessionToken: "test-session-token",
      memberId: "RIC-2024-1234",
      memberType: "INDIAN",
    }))),
    clearMemberSession: vi.fn(),
  };
});

var mockMyBookings;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    myBookings: (...args: any[]) => mockMyBookings(...args),
  },
}));

vi.mock("@/lib/toast", () => ({
  toast: {
    success: vi.fn(),
    error: mockToastError || (mockToastError = vi.fn()),
    info: vi.fn(),
  },
}));

vi.mock("@/components/EventSlider", () => ({
  default: ({ title, emptyMessage }: { title: string; emptyMessage?: string }) => (
    <div data-testid={`slider-${title}`}>
      <h2>{title}</h2>
      <p>{emptyMessage}</p>
    </div>
  ),
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockRouterReplace = mockRouterReplace || vi.fn();
  mockGetMemberSession = mockGetMemberSession || vi.fn(() => ({
    sessionToken: "test-session-token",
    memberId: "RIC-2024-1234",
    memberType: "INDIAN",
  }));
  mockMyBookings = mockMyBookings || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetMemberSession.mockReset();
  mockMyBookings.mockReset();
  mockToastError.mockReset();
});

import MemberBookingsPage from "../../app/member/bookings/page";

describe("MemberBookingsPage", () => {
  const mockBookings = [
    {
      ticketReference: "TKT-001",
      quantity: 2,
      totalAmount: 1000,
      paymentStatus: "CONFIRMED",
      paymentPreference: "ONLINE",
      isCheckedIn: true,
      checkedInAt: "2028-06-15T17:30:00",
      eventTitle: "Summer Music Festival",
      eventDate: "2028-06-15",
      eventStartTime: "18:00:00",
      eventVenue: "Central Park",
      eventUniqueLink: "summer-music-2024",
      bookedAt: "2028-05-01T10:00:00",
      bannerUrl: "https://example.com/banner.jpg",
    },
    {
      ticketReference: "TKT-002",
      quantity: 1,
      totalAmount: 500,
      paymentStatus: "PAY_AT_GATE",
      paymentPreference: "PAY_AT_GATE",
      isCheckedIn: false,
      checkedInAt: null,
      eventTitle: "Tech Conference",
      eventDate: "2028-07-20",
      eventStartTime: "09:00:00",
      eventVenue: "Convention Center",
      eventUniqueLink: "tech-conf-2024",
      bookedAt: "2028-05-02T11:00:00",
      bannerUrl: null,
    },
  ];

  it("redirects to login when not authenticated", () => {
    mockGetMemberSession.mockReturnValueOnce(null);
    render(<MemberBookingsPage />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("shows loading state initially", () => {
    mockMyBookings.mockReturnValueOnce(new Promise(() => {}));
    render(<MemberBookingsPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("displays bookings after loading", async () => {
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    expect(screen.getByText("Tech Conference")).toBeInTheDocument();
  });

  it("shows empty state when no bookings", async () => {
    mockMyBookings.mockResolvedValueOnce([]);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("No bookings yet")).toBeInTheDocument();
    });

    expect(screen.getByText("Browse Events")).toBeInTheDocument();
  });

  it("shows booking count", async () => {
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("2 bookings found")).toBeInTheDocument();
    });
  });

  it("displays payment status badges", async () => {
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
    });

    expect(screen.getByText("PAY AT GATE")).toBeInTheDocument();
  });

  it("shows check-in status", async () => {
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Checked in")).toBeInTheDocument();
    });

    expect(screen.getByText("Not checked in")).toBeInTheDocument();
  });

  it("filters bookings by search query", async () => {
    const user = userEvent.setup();
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search by ticket reference or event title");
    await user.type(searchInput, "TKT-002");

    await waitFor(() => {
      expect(screen.queryByText("Summer Music Festival")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Tech Conference")).toBeInTheDocument();
  });

  it("shows no matches for empty search", async () => {
    const user = userEvent.setup();
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search by ticket reference or event title");
    await user.type(searchInput, "ZZZZZZZ");

    await waitFor(() => {
      expect(screen.getByText("No matches found")).toBeInTheDocument();
    });
  });

  it("handles session expiry error", async () => {
    mockMyBookings.mockRejectedValueOnce({
      status: 401,
      message: "Session expired",
    });
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Session expired. Please log in again.");
    });

    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("handles generic API error", async () => {
    mockMyBookings.mockRejectedValueOnce(new Error("Network error"));
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Network error");
    });
  });

  it("has Profile link", async () => {
    mockMyBookings.mockResolvedValueOnce(mockBookings);
    render(<MemberBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText("Profile")).toBeInTheDocument();
    });
  });
});

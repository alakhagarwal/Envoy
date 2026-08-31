import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";

var mockRouterPush;

vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>("next/navigation");
  return {
    ...actual,
    useRouter: () => ({
      ...actual.useRouter(),
      push: mockRouterPush || (mockRouterPush = vi.fn()),
      replace: vi.fn(),
    }),
    useParams: () => ({ link: "test-event-2024" }),
  };
});

var mockUseRequireMemberAuth;

vi.mock("@/lib/useRequireAuth", () => ({
  useRequireAuth: vi.fn(() => ({ role: "ADMIN", name: "Test", email: "test@test.com" })),
  useRequireMemberAuth: mockUseRequireMemberAuth || (mockUseRequireMemberAuth = vi.fn(() => ({
    sessionToken: "test-session-token",
    memberId: "RIC-2024-1234",
    memberType: "INDIAN",
  }))),
}));

var mockPublicEvent;
var mockInitiateBooking;
var mockToastError;
var mockToastSuccess;

vi.mock("@/lib/api", () => ({
  api: {
    publicEvent: (...args: any[]) => mockPublicEvent(...args),
    initiateBooking: (...args: any[]) => mockInitiateBooking(...args),
  },
}));

vi.mock("@/lib/toast", () => ({
  toast: {
    success: mockToastSuccess || (mockToastSuccess = vi.fn()),
    error: mockToastError || (mockToastError = vi.fn()),
    info: vi.fn(),
  },
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockUseRequireMemberAuth = mockUseRequireMemberAuth || vi.fn(() => ({
    sessionToken: "test-session-token",
    memberId: "RIC-2024-1234",
    memberType: "INDIAN",
  }));
  mockPublicEvent = mockPublicEvent || vi.fn();
  mockInitiateBooking = mockInitiateBooking || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockToastSuccess = mockToastSuccess || vi.fn();
  mockRouterPush.mockReset();
  mockPublicEvent.mockReset();
  mockInitiateBooking.mockReset();
  mockToastError.mockReset();
  mockToastSuccess.mockReset();
  localStorage.clear();
});

import BookEventPage from "../../app/events/[link]/book/page";

describe("BookEventPage", () => {
  const baseEvent = {
    id: "evt-1",
    title: "Summer Music Festival",
    category: "Music",
    eventDate: "2028-06-15",
    startTime: "18:00:00",
    endTime: "22:00:00",
    venue: "Central Park",
    memberTicketPrice: 500,
    guestTicketPrice: 750,
    maxMemberTickets: 4,
    freeMemberTickets: 1,
    maxGuestTickets: 2,
    freeGuestTickets: 0,
    registrationOpen: true,
    isSoldOut: false,
    availableCount: 100,
    totalCapacity: 200,
  };

  it("shows loading state while fetching event", () => {
    mockPublicEvent.mockReturnValueOnce(new Promise(() => {}));
    render(<BookEventPage />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("loads and displays event details", async () => {
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Summer Music Festival" })).toBeInTheDocument();
    });

    expect(screen.getByText("Central Park")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
  });

  it("shows member ticket selector with correct max", async () => {
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Member tickets")).toBeInTheDocument();
    });

    expect(screen.getByText("(min 1, max 4)")).toBeInTheDocument();
  });

  it("shows guest ticket selector when maxGuestTickets > 0", async () => {
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Guest tickets")).toBeInTheDocument();
    });

    expect(screen.getByText("(max 2)")).toBeInTheDocument();
  });

  it("hides guest tickets when maxGuestTickets is 0", async () => {
    mockPublicEvent.mockResolvedValueOnce({ ...baseEvent, maxGuestTickets: 0 });
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Member tickets")).toBeInTheDocument();
    });

    expect(screen.queryByText("Guest tickets")).not.toBeInTheDocument();
  });

  it("shows free ticket info when freeMemberTickets > 0", async () => {
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("1 free member ticket(s) per registration")).toBeInTheDocument();
    });
  });

  it("calculates pricing with free tickets", async () => {
    const user = userEvent.setup();
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Proceed to Verification")).toBeInTheDocument();
    });

    // Default: 1 member, 0 guest -> 0 paid member tickets = Free
    expect(screen.getByText("Free")).toBeInTheDocument();

    // Increase member count to 2 -> 1 paid member ticket
    const plusButton = screen.getAllByText("+")[0];
    await user.click(plusButton);

    expect(screen.getByText("₹500")).toBeInTheDocument();
  });

  it("calls initiateBooking and stores context on proceed", async () => {
    const user = userEvent.setup();
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    mockInitiateBooking.mockResolvedValueOnce({
      sessionToken: "new-token",
      eventId: "evt-1",
      memberQuantity: 1,
      guestQuantity: 0,
    });

    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Proceed to Verification")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Proceed to Verification"));

    await waitFor(() => {
      expect(mockInitiateBooking).toHaveBeenCalledWith({
        sessionToken: "test-session-token",
        eventId: "evt-1",
        memberQuantity: 1,
        guestQuantity: 0,
      });
    });

    const bookingCtx = JSON.parse(localStorage.getItem("bookingCtx") || "{}");
    expect(bookingCtx.sessionToken).toBe("test-session-token");
    expect(bookingCtx.eventId).toBe("evt-1");
    expect(bookingCtx.quantity).toBe(1);
    expect(bookingCtx.pay).toBe("ONLINE");
    expect(mockRouterPush).toHaveBeenCalledWith("/member/otp");
  });

  it("shows sold out state when event is sold out", async () => {
    mockPublicEvent.mockResolvedValueOnce({ ...baseEvent, isSoldOut: true });
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Sold out" })).toBeInTheDocument();
    });

    expect(screen.getByText("This event no longer has seats available.")).toBeInTheDocument();
  });

  it("shows error message when API fails", async () => {
    mockPublicEvent.mockRejectedValueOnce(new Error("Network error"));
    render(<BookEventPage />);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Network error");
    });
  });

  it("disables proceed button while submitting", async () => {
    const user = userEvent.setup();
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    mockInitiateBooking.mockReturnValueOnce(new Promise(() => {}));
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Proceed to Verification")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Proceed to Verification"));
    expect(screen.getByText("Please wait…")).toBeInTheDocument();
  });

  it("shows error on initiateBooking failure", async () => {
    const user = userEvent.setup();
    mockPublicEvent.mockResolvedValueOnce(baseEvent);
    mockInitiateBooking.mockRejectedValueOnce(new Error("Booking failed"));
    render(<BookEventPage />);

    await waitFor(() => {
      expect(screen.getByText("Proceed to Verification")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Proceed to Verification"));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Booking failed");
    });
  });
});

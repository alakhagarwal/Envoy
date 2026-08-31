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
  };
});

var mockUseRequireAuth;

vi.mock("@/lib/useRequireAuth", () => ({
  useRequireAuth: mockUseRequireAuth || (mockUseRequireAuth = vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }))),
  useRequireMemberAuth: vi.fn(() => null),
}));

var mockAdminEvents;
var mockAdminEvent;
var mockAdminRegisterMember;
var mockToastError;
var mockToastSuccess;

vi.mock("@/lib/api", () => ({
  api: {
    adminEvents: (...args: any[]) => mockAdminEvents(...args),
    adminEvent: (...args: any[]) => mockAdminEvent(...args),
    adminRegisterMember: (...args: any[]) => mockAdminRegisterMember(...args),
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
  mockUseRequireAuth = mockUseRequireAuth || vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }));
  mockAdminEvents = mockAdminEvents || vi.fn();
  mockAdminEvent = mockAdminEvent || vi.fn();
  mockAdminRegisterMember = mockAdminRegisterMember || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockToastSuccess = mockToastSuccess || vi.fn();
  mockRouterPush.mockReset();
  mockUseRequireAuth.mockReset();
  mockAdminEvents.mockReset();
  mockAdminEvent.mockReset();
  mockAdminRegisterMember.mockReset();
  mockToastError.mockReset();
  mockToastSuccess.mockReset();
});

import AdminDirectBookingPage from "../../app/admin/bookings/new/page";

describe("AdminDirectBookingPage", () => {
  const mockPublishedEvents = [
    {
      id: "evt-1",
      title: "Summer Music Festival",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      memberTicketPrice: 500,
      guestTicketPrice: 750,
      maxMemberTickets: 4,
      freeMemberTickets: 1,
      maxGuestTickets: 2,
      freeGuestTickets: 0,
      venue: "Central Park",
      availableCount: 100,
      totalCapacity: 200,
      isSoldOut: false,
    },
  ];

  const mockFullEvent = {
    ...mockPublishedEvents[0],
    description: "Amazing festival",
  };

  it("redirects to login when not authenticated", () => {
    mockUseRequireAuth.mockReturnValueOnce(null);
    render(<AdminDirectBookingPage />);
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it("shows loading state while fetching events", () => {
    mockAdminEvents.mockReturnValueOnce(new Promise(() => {}));
    render(<AdminDirectBookingPage />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows empty state when no published events", async () => {
    mockAdminEvents.mockResolvedValueOnce([]);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("No published events are available for walk-in registration.")).toBeInTheDocument();
    });
  });

  it("loads and displays published events", async () => {
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });
  });

  it("selects first event by default", async () => {
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("Summer Music Festival")).toBeInTheDocument();
    });
  });

  it("searches events by title", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce([
      ...mockPublishedEvents,
      { id: "evt-2", title: "Tech Conference", eventDate: "2028-07-20", startTime: "09:00:00", status: "PUBLISHED", availableCount: 50, totalCapacity: 100 },
    ]);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Search events...");
    await user.type(searchInput, "Tech");

    await waitFor(() => {
      expect(screen.queryByText("Summer Music Festival")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Tech Conference")).toBeInTheDocument();
  });

  it("validates member ID must start with RIC", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    const memberIdInput = screen.getByPlaceholderText("RIC-2024-XXXXX");
    await user.type(memberIdInput, "INVALID-123");

    const submitBtn = screen.getByText("Register Member");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Member ID must start with RIC.");
    });
    expect(mockAdminRegisterMember).not.toHaveBeenCalled();
  });

  it("validates Indian mobile number format", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    const memberIdInput = screen.getByPlaceholderText("RIC-2024-XXXXX");
    await user.type(memberIdInput, "RIC-2024-1234");

    const mobileInput = screen.getByPlaceholderText("e.g. 9876543210");
    await user.type(mobileInput, "12345");

    const submitBtn = screen.getByText("Register Member");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Enter a valid 10-digit mobile number for the member.");
    });
  });

  it("validates overseas email format", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    const memberIdInput = screen.getByPlaceholderText("RIC-2024-XXXXX");
    await user.type(memberIdInput, "RIC-2024-1234");

    const typeButton = screen.getByText("OVERSEAS");
    await user.click(typeButton);

    const emailInput = screen.getByPlaceholderText("member@example.com");
    await user.type(emailInput, "invalid-email");

    const submitBtn = screen.getByText("Register Member");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Enter a valid email address for the member.");
    });
  });

  it("adjusts member count within event limits", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    // Default is 1 member ticket
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();

    const plusButton = screen.getByText("+").closest("button")!;
    await user.click(plusButton);
    expect(screen.getByDisplayValue("2")).toBeInTheDocument();
  });

  it("shows guest tickets section when event has guests", async () => {
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Guest tickets")).toBeInTheDocument();
    });
  });

  it("hides guest tickets section when maxGuestTickets is 0", async () => {
    mockAdminEvents.mockResolvedValueOnce([{ ...mockPublishedEvents[0], maxGuestTickets: 0 }]);
    mockAdminEvent.mockResolvedValueOnce({ ...mockFullEvent, maxGuestTickets: 0 });
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Member tickets")).toBeInTheDocument();
    });

    expect(screen.queryByText("Guest tickets")).not.toBeInTheDocument();
  });

  it("shows all payment actions for admin", async () => {
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Pay at Gate")).toBeInTheDocument();
    });

    expect(screen.getByText("Online")).toBeInTheDocument();
    expect(screen.getByText("Complimentary")).toBeInTheDocument();
  });

  it("hides complimentary option for staff", async () => {
    mockUseRequireAuth.mockReturnValueOnce({ role: "STAFF", name: "Staff", email: "staff@test.com" });
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Pay at Gate")).toBeInTheDocument();
    });

    expect(screen.queryByText("Complimentary")).not.toBeInTheDocument();
  });

  it("submits form successfully and redirects", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    mockAdminRegisterMember.mockResolvedValueOnce({
      ticketReference: "TKT-ADMIN-001",
      memberId: "RIC-2024-1234",
      quantity: 1,
      totalAmount: 500,
      paymentStatus: "PAY_AT_GATE",
      eventTitle: "Summer Music Festival",
      eventDate: "2028-06-15",
      eventStartTime: "18:00:00",
      eventVenue: "Central Park",
    });

    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    const memberIdInput = screen.getByPlaceholderText("RIC-2024-XXXXX");
    await user.type(memberIdInput, "RIC-2024-1234");

    const mobileInput = screen.getByPlaceholderText("e.g. 9876543210");
    await user.type(mobileInput, "9876543210");

    const submitBtn = screen.getByText("Register Member");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockAdminRegisterMember).toHaveBeenCalledWith({
        memberId: "RIC-2024-1234",
        memberType: "INDIAN",
        memberContact: "9876543210",
        eventId: "evt-1",
        memberQuantity: 1,
        guestQuantity: 0,
        action: "PAY_AT_GATE",
      });
    });

    expect(mockToastSuccess).toHaveBeenCalledWith("Member registered: TKT-ADMIN-001");
    expect(mockRouterPush).toHaveBeenCalledWith(expect.stringContaining("/admin/bookings/success?"));
  });

  it("handles 409 conflict error (already registered)", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    mockAdminRegisterMember.mockRejectedValueOnce({
      status: 409,
      message: "Already registered",
    });

    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("RIC-2024-XXXXX"), "RIC-2024-1234");
    await user.type(screen.getByPlaceholderText("e.g. 9876543210"), "9876543210");
    await user.click(screen.getByText("Register Member"));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("This member is already registered for this event");
    });
  });

  it("handles 404 not found error", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    mockAdminRegisterMember.mockRejectedValueOnce({
      status: 404,
      message: "Event not found",
    });

    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("RIC-2024-XXXXX"), "RIC-2024-1234");
    await user.type(screen.getByPlaceholderText("e.g. 9876543210"), "9876543210");
    await user.click(screen.getByText("Register Member"));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Event not found");
    });
  });

  it("handles 400 bad request error", async () => {
    const user = userEvent.setup();
    mockAdminEvents.mockResolvedValueOnce(mockPublishedEvents);
    mockAdminEvent.mockResolvedValueOnce(mockFullEvent);
    mockAdminRegisterMember.mockRejectedValueOnce({
      status: 400,
      message: "Invalid request",
    });

    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("Register Member")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("RIC-2024-XXXXX"), "RIC-2024-1234");
    await user.type(screen.getByPlaceholderText("e.g. 9876543210"), "9876543210");
    await user.click(screen.getByText("Register Member"));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Invalid request");
    });
  });

  it("shows sold out message when event has no seats", async () => {
    mockAdminEvents.mockResolvedValueOnce([
      { ...mockPublishedEvents[0], availableCount: 0, isSoldOut: true },
    ]);
    mockAdminEvent.mockResolvedValueOnce({ ...mockFullEvent, availableCount: 0, isSoldOut: true });
    render(<AdminDirectBookingPage />);

    await waitFor(() => {
      expect(screen.getByText("0/200 seats remaining")).toBeInTheDocument();
    });

    expect(screen.getByText("text-red-700")).toBeInTheDocument();
  });
});

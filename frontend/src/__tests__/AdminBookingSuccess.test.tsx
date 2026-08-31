import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

var mockRouterPush;
var mockRouterReplace;
var mockSearchParamsState;

vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<typeof import("next/navigation")>("next/navigation");
  return {
    ...actual,
    useRouter: () => ({
      ...actual.useRouter(),
      push: mockRouterPush || (mockRouterPush = vi.fn()),
      replace: mockRouterReplace || (mockRouterReplace = vi.fn()),
    }),
    useSearchParams: () => (mockSearchParamsState || (mockSearchParamsState = { current: new URLSearchParams("ticketReference=TKT-ADMIN-001&quantity=2&totalAmount=1000&paymentStatus=PAY_AT_GATE&memberId=RIC-2024-1234&eventTitle=Summer+Music+Festival&eventDate=2028-06-15&eventStartTime=18:00:00&eventVenue=Central+Park&bookedBy=admin&bookedAt=2028-05-01T10:00:00&memberContact=9876543210") })).current,
  };
});

var mockGetSession;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return { ...actual, getSession: mockGetSession || (mockGetSession = vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }))) };
});

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockqr"),
  },
}));

vi.mock("@/lib/ticketPdf", () => ({
  generateTicketPdf: vi.fn(),
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockRouterReplace = mockRouterReplace || vi.fn();
  mockGetSession = mockGetSession || vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }));
  mockSearchParamsState = mockSearchParamsState || { current: new URLSearchParams("ticketReference=TKT-ADMIN-001&quantity=2&totalAmount=1000&paymentStatus=PAY_AT_GATE&memberId=RIC-2024-1234&eventTitle=Summer+Music+Festival&eventDate=2028-06-15&eventStartTime=18:00:00&eventVenue=Central+Park&bookedBy=admin&bookedAt=2028-05-01T10:00:00&memberContact=9876543210") };
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetSession.mockReset();
  mockSearchParamsState.current = new URLSearchParams(
    "ticketReference=TKT-ADMIN-001&quantity=2&totalAmount=1000&paymentStatus=PAY_AT_GATE&memberId=RIC-2024-1234&eventTitle=Summer+Music+Festival&eventDate=2028-06-15&eventStartTime=18:00:00&eventVenue=Central+Park&bookedBy=admin&bookedAt=2028-05-01T10:00:00&memberContact=9876543210",
  );
});

import AdminBookingSuccess from "../../app/admin/bookings/success/page";

describe("AdminBookingSuccess", () => {
  it("redirects to login when not authenticated", () => {
    mockGetSession.mockReturnValueOnce(null);
    render(<AdminBookingSuccess />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/login");
  });

  it("redirects to new booking when no ticket ref", () => {
    mockSearchParamsState.current = new URLSearchParams("");
    render(<AdminBookingSuccess />);
    expect(mockRouterReplace).toHaveBeenCalledWith("/admin/bookings/new");
  });

  it("displays booking details from search params", async () => {
    render(<AdminBookingSuccess />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    expect(screen.getByText("TKT-ADMIN-001")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows formatted amount", async () => {
    render(<AdminBookingSuccess />);

    await waitFor(() => {
      expect(screen.getByText("₹1,000.00")).toBeInTheDocument();
    });
  });

  it("does not show a WhatsApp send option", async () => {
    render(<AdminBookingSuccess />);

    await waitFor(() => {
      expect(screen.getByText("TKT-ADMIN-001")).toBeInTheDocument();
    });

    expect(screen.queryByText("Send Ticket via WhatsApp")).not.toBeInTheDocument();
  });

  it("generates QR code", async () => {
    render(<AdminBookingSuccess />);

    await waitFor(() => {
      expect(screen.getByAltText("QR Code")).toBeInTheDocument();
    });
  });

  it("has navigation links", async () => {
    render(<AdminBookingSuccess />);

    await waitFor(() => {
      expect(screen.getByText("Download Ticket PDF")).toBeInTheDocument();
    });

    expect(screen.getByText("Print Ticket")).toBeInTheDocument();
    expect(screen.getByText("Register Another Member")).toBeInTheDocument();
    expect(screen.getByText("Back to Dashboard")).toBeInTheDocument();
  });
});

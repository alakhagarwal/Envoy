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

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockqrcode"),
  },
}));

vi.mock("@/lib/ticketPdf", () => ({
  generateTicketPdf: vi.fn(),
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockRouterPush.mockClear();
  sessionStorage.clear();
});

import ThankYouPage from "../../app/success/thanku/page";

describe("ThankYouPage", () => {
  const bookingResult = {
    ticketReference: "TKT-2024-001",
    eventTitle: "Summer Music Festival",
    quantity: 2,
    totalAmount: 1000,
    paymentStatus: "CONFIRMED",
    venue: "Central Park",
    additionalVenueInfo: "Gate 2",
    eventDate: "2028-06-15",
    startTime: "18:00:00",
    endTime: "22:00:00",
    contactPersonName: "John Doe",
    contactPersonPhone: "9876543210",
  };

  it("shows loading without booking result", () => {
    render(<ThankYouPage />);
    expect(screen.getByText("Booking Confirmed")).toBeInTheDocument();
  });

  it("displays booking details when result exists", async () => {
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    });

    expect(screen.getByText("TKT-2024-001")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows amount as formatted currency for paid bookings", async () => {
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("₹1,000")).toBeInTheDocument();
    });
  });

  it("shows Free for free bookings", async () => {
    sessionStorage.setItem("bookingResult", JSON.stringify({
      ...bookingResult,
      totalAmount: 0,
      paymentStatus: "FREE",
    }));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("Free")).toBeInTheDocument();
    });
  });

  it("shows pay at gate warning", async () => {
    sessionStorage.setItem("bookingResult", JSON.stringify({
      ...bookingResult,
      paymentStatus: "PAY_AT_GATE",
    }));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText(/Please pay at the venue/)).toBeInTheDocument();
    });
  });

  it("generates and displays QR code", async () => {
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByAltText("Ticket QR")).toBeInTheDocument();
    });
  });

  it("share button calls navigator.share or clipboard", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    const mockClipboardWrite = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText: mockClipboardWrite },
      share: vi.fn().mockRejectedValue(new Error("Not supported")),
    });

    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("Share Booking")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Share Booking"));
    expect(mockClipboardWrite).toHaveBeenCalled();
  });

  it("download ticket button calls generateTicketPdf", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    const { generateTicketPdf } = await import("@/lib/ticketPdf");
    const mockGenerateTicketPdf = vi.mocked(generateTicketPdf);

    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("Download Ticket")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Download Ticket"));
    expect(mockGenerateTicketPdf).toHaveBeenCalled();
  });

  it("navigates back to events", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem("bookingResult", JSON.stringify(bookingResult));
    render(<ThankYouPage />);

    await waitFor(() => {
      expect(screen.getByText("← Back to Events")).toBeInTheDocument();
    });

    await user.click(screen.getByText("← Back to Events"));
    expect(mockRouterPush).toHaveBeenCalledWith("/events");
  });
});

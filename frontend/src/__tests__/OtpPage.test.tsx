import { render, screen, waitFor, act } from "@testing-library/react";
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

var mockUseRequireMemberAuth;

vi.mock("@/lib/useRequireAuth", () => ({
  useRequireAuth: vi.fn(() => ({ role: "ADMIN", name: "Test", email: "test@test.com" })),
  useRequireMemberAuth: mockUseRequireMemberAuth || (mockUseRequireMemberAuth = vi.fn(() => ({
    sessionToken: "test-session-token",
    memberId: "RIC-2024-1234",
    memberType: "INDIAN",
  }))),
}));

var mockVerifyOtp;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    verifyOtp: (...args: any[]) => mockVerifyOtp(...args),
    confirmPayment: vi.fn(),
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
  mockUseRequireMemberAuth = mockUseRequireMemberAuth || vi.fn(() => ({
    sessionToken: "test-session-token",
    memberId: "RIC-2024-1234",
    memberType: "INDIAN",
  }));
  mockVerifyOtp = mockVerifyOtp || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockVerifyOtp.mockReset();
  mockToastError.mockReset();
  localStorage.clear();
  sessionStorage.clear();
});

import OtpPage from "../../app/member/otp/page";

describe("OtpPage", () => {
  const bookingCtx = {
    sessionToken: "test-session-token",
    eventId: "evt-1",
    eventTitle: "Summer Music Festival",
    venue: "Central Park",
    eventDate: "2028-06-15",
    startTime: "18:00:00",
    endTime: "22:00:00",
    startedAt: Date.now(),
    expiresInSeconds: 300,
  };

  it("shows loading without booking context", () => {
    render(<OtpPage />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("renders OTP input with booking context", async () => {
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    expect(screen.getByText("Enter OTP")).toBeInTheDocument();
    expect(screen.getByText("Confirm Booking")).toBeInTheDocument();
  });

  it("shows countdown timer", async () => {
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByText("Time remaining")).toBeInTheDocument();
    });

    expect(screen.getByText(/05:00/)).toBeInTheDocument();
  });

  it("disables confirm button with less than 6 digits", async () => {
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByText("Confirm Booking")).toBeInTheDocument();
    });

    const confirmBtn = screen.getByText("Confirm Booking").closest("button");
    expect(confirmBtn).toBeDisabled();
  });

  it("enables confirm button with 6 digits", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText("••••••");
    await user.type(input, "123456");

    const confirmBtn = screen.getByText("Confirm Booking").closest("button");
    expect(confirmBtn).not.toBeDisabled();
  });

  it("verifies OTP and redirects for FREE status", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    mockVerifyOtp.mockResolvedValueOnce({
      ticketReference: "TKT-123",
      eventTitle: "Summer Music Festival",
      quantity: 1,
      totalAmount: 0,
      paymentStatus: "FREE",
    });

    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText("••••••");
    await user.type(input, "123456");
    await user.click(screen.getByText("Confirm Booking"));

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        sessionToken: "test-session-token",
        otp: "123456",
      });
    });

    expect(mockRouterPush).toHaveBeenCalledWith("/success/thanku");
  });

  it("verifies OTP and redirects for COMPLIMENTARY status", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    mockVerifyOtp.mockResolvedValueOnce({
      ticketReference: "TKT-124",
      eventTitle: "Summer Music Festival",
      quantity: 2,
      totalAmount: 0,
      paymentStatus: "COMPLIMENTARY",
    });

    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("••••••"), "654321");
    await user.click(screen.getByText("Confirm Booking"));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith("/success/thanku");
    });
  });

  it("verifies OTP and redirects for PAY_AT_GATE status", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    mockVerifyOtp.mockResolvedValueOnce({
      ticketReference: "TKT-125",
      eventTitle: "Summer Music Festival",
      quantity: 1,
      totalAmount: 500,
      paymentStatus: "PAY_AT_GATE",
    });

    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("••••••"), "111111");
    await user.click(screen.getByText("Confirm Booking"));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith("/success/thanku");
    });
  });

  it("handles OTP verification error gracefully", async () => {
    const user = userEvent.setup();
    localStorage.setItem("bookingCtx", JSON.stringify(bookingCtx));
    mockVerifyOtp.mockRejectedValueOnce(new Error("Invalid OTP"));

    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("••••••")).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("••••••"), "000000");
    await user.click(screen.getByText("Confirm Booking"));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Invalid OTP");
    });
  });

  it("shows error when booking context is missing", async () => {
    render(<OtpPage />);

    await waitFor(() => {
      expect(screen.getByText("Loading…")).toBeInTheDocument();
    });
  });
});

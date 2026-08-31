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

var mockGetSession;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return { ...actual, getSession: mockGetSession || (mockGetSession = vi.fn(() => null)) };
});

var mockPublicEvent;
var mockToastError;

vi.mock("@/lib/api", () => ({
  api: {
    publicEvent: (...args: any[]) => mockPublicEvent(...args),
  },
  displayStatus: vi.fn((event) => event.status || "DRAFT"),
}));

vi.mock("@/lib/toast", () => ({
  toast: {
    error: mockToastError || (mockToastError = vi.fn()),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockGetSession = mockGetSession || vi.fn(() => null);
  mockPublicEvent = mockPublicEvent || vi.fn();
  mockToastError = mockToastError || vi.fn();
  mockRouterPush.mockReset();
  mockGetSession.mockReset();
  mockPublicEvent.mockReset();
  mockToastError.mockReset();
});

import EventDetails from "../../app/events/[link]/page";

describe("EventDetailsPage", () => {
  it("shows loading state initially", () => {
    mockPublicEvent.mockReturnValueOnce(new Promise(() => {}));
    render(<EventDetails />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("loads and displays event details", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Summer Music Festival",
      category: "Music",
      venue: "Central Park",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      endTime: "22:00:00",
      description: "An amazing music festival.",
      bannerUrl: "https://example.com/banner.jpg",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
      contactPersonName: "John Doe",
      contactPersonPhone: "9876543210",
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Summer Music Festival" })).toBeInTheDocument();
    });

    expect(screen.getByText("An amazing music festival.")).toBeInTheDocument();
    expect(screen.getByText("Central Park")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
  });

  it("shows Book Now button when registration is open", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Book Now")).toBeInTheDocument();
    });
  });

  it("shows Sold Out label when event is sold out", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Sold Out Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: true,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Sold Out")).toBeInTheDocument();
    });
  });

  it("shows Registration Closed when registration is not open", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Closed Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: false,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Registration Closed")).toBeInTheDocument();
    });
  });

  it("shows Event Completed when event date is past", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Past Event",
      category: "Music",
      eventDate: "2020-01-01",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Event Completed")).toBeInTheDocument();
    });
  });

  it("shows important notes when present", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: ["Bring ID", "No outside food"],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Important Notes")).toBeInTheDocument();
    });

    expect(screen.getByText("Bring ID")).toBeInTheDocument();
    expect(screen.getByText("No outside food")).toBeInTheDocument();
  });

  it("shows photos section when media has photos", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [
        { id: "m1", mediaType: "PHOTO", url: "https://example.com/photo1.jpg", caption: null, sortOrder: 0, uploadedAt: "" },
      ],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Photos (1)")).toBeInTheDocument();
    });
  });

  it("shows videos section when media has videos", async () => {
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [
        { id: "m2", mediaType: "VIDEO", url: "https://example.com/video.mp4", caption: null, sortOrder: 1, uploadedAt: "" },
      ],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Videos (1)")).toBeInTheDocument();
    });
  });

  it("shows admin/staff specific links", async () => {
    mockGetSession.mockReturnValueOnce({ role: "ADMIN", name: "Admin", email: "admin@test.com" });
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Registrations")).toBeInTheDocument();
    });
    expect(screen.getByText("Payment Summary")).toBeInTheDocument();
  });

  it("hides Book Now for admin/staff users", async () => {
    mockGetSession.mockReturnValueOnce({ role: "ADMIN", name: "Admin", email: "admin@test.com" });
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.queryByText("Book Now")).not.toBeInTheDocument();
    });
  });

  it("navigates to booking page when Book Now is clicked", async () => {
    const user = userEvent.setup();
    mockPublicEvent.mockResolvedValueOnce({
      id: "evt-1",
      title: "Test Event",
      category: "Music",
      eventDate: "2028-06-15",
      startTime: "18:00:00",
      status: "PUBLISHED",
      registrationOpen: true,
      isSoldOut: false,
      media: [],
      importantNotes: [],
    });

    render(<EventDetails />);

    await waitFor(() => {
      expect(screen.getByText("Book Now")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Book Now"));
    expect(mockRouterPush).toHaveBeenCalledWith("/events/test-event-2024/book");
  });
});

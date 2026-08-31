import { render, screen, waitFor } from "@testing-library/react";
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

vi.mock("@/lib/api", () => ({
  api: {
    adminEvent: (...args: any[]) => mockAdminEvent(...args),
  },
  displayStatus: vi.fn((event) => event.status || "DRAFT"),
}));

beforeEach(() => {
  mockRouterPush = mockRouterPush || vi.fn();
  mockRouterReplace = mockRouterReplace || vi.fn();
  mockGetSession = mockGetSession || vi.fn(() => ({ role: "ADMIN", name: "Test Admin", email: "admin@test.com" }));
  mockAdminEvent = mockAdminEvent || vi.fn();
  mockRouterPush.mockReset();
  mockRouterReplace.mockReset();
  mockGetSession.mockReset();
  mockAdminEvent.mockReset();
});

import EditEvent from "../../app/admin/events/[id]/page";

describe("EditEventPage", () => {
  it("redirects non-admin to login", () => {
    mockGetSession.mockReturnValueOnce(null);
    render(<EditEvent />);
    expect(mockRouterPush).toHaveBeenCalledWith("/login");
  });

  it("shows loading while fetching event", () => {
    mockAdminEvent.mockReturnValueOnce(new Promise(() => {}));
    render(<EditEvent />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("renders event form with event data after load", async () => {
    mockAdminEvent.mockResolvedValueOnce({
      id: "evt-123",
      title: "Test Event",
      status: "PUBLISHED",
      eventDate: "2028-01-15",
      startTime: "18:00:00",
      endTime: "20:00:00",
      importantNotes: [],
    });

    render(<EditEvent />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Test Event" })).toBeInTheDocument();
    });

    expect(screen.getByRole("heading", { name: "Basic details" })).toBeInTheDocument();
    expect(screen.getByText("Save Changes")).toBeInTheDocument();
    expect(screen.getByText("Publish")).toBeInTheDocument();
  });

  it("shows View Details link", async () => {
    mockAdminEvent.mockResolvedValueOnce({
      id: "evt-123",
      title: "Test Event",
      status: "PUBLISHED",
      importantNotes: [],
    });

    render(<EditEvent />);

    await waitFor(() => {
      expect(screen.getByText("View Details")).toBeInTheDocument();
    });
  });

  it("displays event status eyebrow", async () => {
    mockAdminEvent.mockResolvedValueOnce({
      id: "evt-123",
      title: "Test Event",
      status: "PUBLISHED",
      importantNotes: [],
    });

    render(<EditEvent />);

    await waitFor(() => {
      expect(screen.getByText("Admin · PUBLISHED")).toBeInTheDocument();
    });
  });
});

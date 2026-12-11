import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CONDITIONAL_FORM } from "@/test/conditionalFixture";

/*
 * /requests/{token}/answers (backend BATCH23): an applicant changes the answers of a registration under review.
 * The API client is mocked; nothing leaves the test.
 */
const get = vi.fn();
const put = vi.fn();
vi.mock("@/api/client", () => ({ default: { get, put, post: vi.fn() } }));

const RequestAnswers = (await import("./requestanswers.jsx")).default;

const TOKEN = "PxRequestToken0123456789abcdefgh";
const URL_ = `/api/v1/registration-requests/${TOKEN}/answers`;
const PAGE = (over = {}) => ({
  request_id: 61,
  status: "pending",
  editable: true,
  reason: null,
  event: { id: 70, name: "Civic tech hackathon", slug: "civic-tech", starts_at: "2027-01-23T09:00:00+05:30", club: { name: "GDG Cloud Trivandrum" } },
  questions: CONDITIONAL_FORM,
  answers: { status: "Student", college: "CET", year: "2", degree_type: "UG", tshirt: "M" },
  status_url: `https://myotherapp.in/requests/${TOKEN}`,
  ...over,
});
const failed = (status, data = null) => Object.assign(new Error(`status ${status}`), { response: { status, data, headers: {} } });

const show = () =>
  render(
    <MemoryRouter>
      <RequestAnswers token={TOKEN} />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("editing a request's answers", () => {
  it("shows every question prefilled, follows the conditions, and saves them all with PUT", async () => {
    get.mockResolvedValue({ data: PAGE() });
    put.mockImplementation(async (_url, body) => ({ data: PAGE({ answers: body.answers }) }));
    show();
    expect(await screen.findByRole("heading", { level: 1, name: "Edit your answers" })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(URL_, { skipAuth: true });
    expect(screen.getByLabelText(/^College name/)).toHaveValue("CET");
    // Working instead: the student questions go, the work ones come.
    fireEvent.click(within(screen.getByRole("group", { name: /working or a student/ })).getByLabelText("Working"));
    expect(screen.queryByLabelText(/^College name/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Company/), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText(/^Years of experience/), { target: { value: "3-5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save my answers" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Your answers are saved" })).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith(URL_, { answers: { status: "Working", company: "Acme", experience: "3-5", tshirt: "M" } }, { skipAuth: true });
    expect(screen.getByRole("link", { name: "View your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
  });

  it("says why when the club has decided meanwhile (409 REQUEST_NOT_EDITABLE)", async () => {
    get.mockResolvedValue({ data: PAGE() });
    put.mockRejectedValue(failed(409, { error_code: "REQUEST_NOT_EDITABLE", errors: { reason: "decided" } }));
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Save my answers" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Your answers can’t be changed now" })).toBeInTheDocument();
    expect(screen.getByText(/already decided/)).toBeInTheDocument();
  });

  it("opens locked when the read says it can't be edited", async () => {
    get.mockResolvedValue({ data: PAGE({ editable: false, reason: "event_closed" }) });
    show();
    expect(await screen.findByText(/Registration for this event has closed/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save my answers" })).toBeNull();
  });

  it("names a link that is no good", async () => {
    get.mockRejectedValue(failed(404, { error_code: "REQUEST_NOT_FOUND" }));
    show();
    expect(await screen.findByRole("heading", { level: 1, name: "This link doesn’t work" })).toBeInTheDocument();
  });

  it("keeps the form and marks the answers the API refused", async () => {
    get.mockResolvedValue({ data: PAGE() });
    put.mockRejectedValue(failed(400, { errors: { college: "Name your college." } }));
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Save my answers" }));
    await waitFor(() => expect(screen.getByText("Name your college.")).toBeInTheDocument());
    expect(screen.getByRole("heading", { level: 1, name: "Edit your answers" })).toBeInTheDocument();
  });
});

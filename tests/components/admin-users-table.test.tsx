import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/[locale]/admin/users/actions", () => ({
  updateEditorialUser: vi.fn(async () => ({ status: "idle", message: "" })),
}));

import { UsersTable } from "@/app/[locale]/admin/users/users-table";
import { LocaleProvider } from "@/app/lib/locale-context";

const users = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    email: "admin@example.com",
    role: "admin" as const,
    blocked: false,
    status: "active" as const,
    lastSignInAt: null,
    createdAt: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    email: "editor@example.com",
    role: "editor" as const,
    blocked: false,
    status: "active" as const,
    lastSignInAt: null,
    createdAt: null,
  },
];

describe("admin users table", () => {
  it("shows block and delete actions per user and protects the administrator", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider locale="es">
        <UsersTable administratorId={users[0].id} users={users} />
      </LocaleProvider>,
    );

    expect(screen.getAllByRole("button", { name: "Bloquear editor@example.com" })).toHaveLength(2);
    expect(screen.getAllByText("Cuenta protegida")).toHaveLength(2);
    await user.click(screen.getAllByRole("button", { name: "Eliminar cuenta editor@example.com" })[0]);
    expect(screen.getByRole("dialog", { name: "Eliminar cuenta" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Identificador de la cuenta/)).toBeInTheDocument();
  });
});

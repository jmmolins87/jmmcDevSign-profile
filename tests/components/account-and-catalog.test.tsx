import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/app/[locale]/auth/actions", () => ({ signOut: vi.fn(async () => ({ status: "success" })) }));

import { AccountMenu, initialsFor } from "@/app/[locale]/_components/account-menu";
import { PostCatalogCards } from "@/app/[locale]/blog/editor/post-catalog-cards";
import type { EditorialPost } from "@/app/[locale]/blog/repositories/post-repository";
import { LocaleProvider } from "@/app/lib/locale-context";
import { COVER_ASSETS, POST_FIXTURES } from "@/tests/fixtures/post-fixtures";

describe("AccountMenu", () => {
  it("shows initials and an accessible menu with role links", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider locale="es">
        <AccountMenu avatarUrl={null} email="hola@jmmcdevsign.es" name="Juan María Molins" role="admin" />
      </LocaleProvider>,
    );
    expect(initialsFor("Juan María Molins", "x@y.es")).toBe("JM");
    const button = screen.getByRole("button", { name: /Cuenta de Juan María Molins/ });
    expect(button).toHaveTextContent("JM");
    await user.click(button);
    expect(screen.getByRole("menuitem", { name: "Mi cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Editor del blog" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Administración" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Cerrar sesión" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("PostCatalogCards", () => {
  it("shows cover thumbnails, placeholder, page size 3/6/9 and pagination", async () => {
    const user = userEvent.setup();
    const posts: EditorialPost[] = Array.from({ length: 10 }, (_, index) => ({
      post: {
        ...POST_FIXTURES[0],
        id: `post-${index}`,
        title: `Publicación ${index + 1}`,
        coverAssetId: index === 0 ? COVER_ASSETS[0].id : undefined,
      },
      slugLocked: false,
      version: 1,
    }));
    const onSelect = vi.fn();
    render(
      <PostCatalogCards
        covers={COVER_ASSETS}
        disabled={false}
        formatDate={(post) => post.updatedAt.slice(0, 10)}
        onSelect={onSelect}
        posts={posts}
        scheduledTitles={false}
        selectedId="post-0"
      />,
    );
    expect(screen.getByAltText(COVER_ASSETS[0].alt)).toBeInTheDocument();
    expect(screen.getAllByText(/Sin portada/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Publicación 6/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Publicación 7 ·/ })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Publicaciones por página"), "3");
    expect(screen.queryByRole("button", { name: /Publicación 4 ·/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: /Publicación 4 ·/ }));
    expect(onSelect).toHaveBeenCalledWith("post-3");
  });
});

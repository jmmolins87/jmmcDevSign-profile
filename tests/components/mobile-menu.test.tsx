import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/es/admin",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, href, onClick, ...props }: { children: React.ReactNode; href: string; onClick?: () => void }) => (
    <a href={href} onClick={onClick} {...props}>{children}</a>
  ),
}));

import { MobileMenu } from "@/app/[locale]/_components/mobile-menu";

describe("mobile menu", () => {
  it("opens full-width below the header with internal scroll, not shifted right", async () => {
    const user = userEvent.setup();
    render(<MobileMenu />);
    await user.click(screen.getByRole("button", { name: "Menú" }));
    const panel = document.getElementById("mobile-navigation");
    expect(panel).not.toBeNull();
    expect(panel?.className).toContain("fixed");
    expect(panel?.className).toContain("inset-x-0");
    expect(panel?.className).toContain("w-full");
    expect(panel?.className).toContain("overflow-y-auto");
    expect(panel?.className).not.toContain("inset-inline-0");
    expect(panel?.className).not.toContain("absolute");
  });
});

import { BrandMark } from "@/components/brand/brand-mark";
import { CustomerBottomNav, CustomerTopLinks } from "@/components/layout/customer-nav";

/**
 * Customer area (requires a session; src/proxy.ts and each page check it).
 * Phones: bottom bar. Desktop: top bar with the same links.
 */
export default function CustomerLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <div className="hidden bg-pitch-900 lg:block">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between px-6">
          <BrandMark caption="Cancha de futsal" />
          <nav aria-label="Navegación principal">
            <CustomerTopLinks />
          </nav>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col pb-24 lg:max-w-2xl lg:pt-6 lg:pb-10">
        {children}
      </div>
      <CustomerBottomNav />
    </div>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PoEssential",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer>
          <p>
            This product isn&apos;t affiliated with or endorsed by Grinding Gear Games in any way.
          </p>
        </footer>
      </body>
    </html>
  );
}

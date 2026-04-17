import "./globals.css";

export const metadata = {
  title: "Finances Pro Dashboard",
  description: "Advanced dynamic financial overview",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className="dark">
      <body className="antialiased font-sans flex flex-col h-screen overflow-hidden">
        {children}
      </body>
    </html>
  );
}

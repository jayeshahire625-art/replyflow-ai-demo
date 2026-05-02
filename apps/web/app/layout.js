import "./globals.css";

export const metadata = {
  title: "ReplyFlow AI (Demo Version - No API)",
  description: "Rule-based AI messaging assistant demo prepared for production deployment."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

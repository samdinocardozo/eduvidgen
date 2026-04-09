import { Cormorant_Garamond, DM_Sans, Moirai_One, Inter } from "next/font/google";
import "./styles/globals.css";

const cormorant = Cormorant_Garamond({ weight: ["300", "400", "600"], subsets: ["latin"], variable: "--font-display" });
const dmSans = DM_Sans({ weight: ["300", "400", "500"], subsets: ["latin"], variable: "--font-body" });
const moiraiOne = Moirai_One({ weight: "400", subsets: ["latin"], variable: "--font-dot" });
const inter = Inter({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "EduVidGen – AI Educational Video Maker",
  description: "Create stunning educational videos with AI",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${dmSans.variable} ${moiraiOne.variable} ${inter.variable}`}>
        {children}
      </body>
    </html>
  );
}

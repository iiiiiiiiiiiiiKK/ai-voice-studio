import "./globals.css";

export const metadata = {
  title: "AI Voice Studio — 开源 AI 配音工作台",
  description: "内置 18 个 Fish Audio 克隆音色，填入你自己的 Fish API Key 即可生成语音、试听、导出。",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

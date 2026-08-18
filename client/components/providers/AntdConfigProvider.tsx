"use client";

import { App, ConfigProvider } from "antd";

const theme = {
  token: {
    colorPrimary: "#146174",
    colorInfo: "#146174",
    colorLink: "#146174",
    colorError: "#de311a",
    colorWarning: "#f59e0b",
    borderRadius: 8,
    fontFamily:
      '"Segoe UI", ui-sans-serif, system-ui, -apple-system, sans-serif',
  },
};

export default function AntdConfigProvider({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={theme}>
      <App>{children}</App>
    </ConfigProvider>
  );
}

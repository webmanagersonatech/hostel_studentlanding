import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Toaster } from "react-hot-toast";
import { PortalProvider } from "@/context/PortalContext";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <PortalProvider>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <Component {...pageProps} />
      <Toaster position="top-center" toastOptions={{ duration: 4000, style: { borderRadius: "16px", fontWeight: 600, color: "#10222d" } }} />
    </PortalProvider>
  );
}

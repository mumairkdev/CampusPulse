import Portal from "@/components/layout/portal";

export default function Layout({ children }) {
  return <Portal role="management">{children}</Portal>;
}

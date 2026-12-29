import Portal from "@/components/layout/portal";

export default function Layout({ children }) {
  return <Portal role="faculty">{children}</Portal>;
}

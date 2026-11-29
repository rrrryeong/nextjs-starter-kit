import AccountPage from "@/components/account-page";

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  return <AccountPage key={mode} initialMode={mode === "register" ? "register" : "login"} />;
}

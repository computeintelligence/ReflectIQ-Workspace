import { useEffect } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useAccount } from "@/hooks/useAccount";
import { useAuth } from "@/lib/AuthContext";
import { getWorkspaces, updateWorkspace } from "@/lib/workspace-fns";
import { uploadWorkspaceLogo } from "@/lib/workspace-logo";
import { setActiveWorkspaceId } from "@/lib/workspace-scope";

// The workspace the app speaks for: its name, its logo and the people in it. One
// query serves the menu selector, the profile icon and the greeting, and every
// screen that names the person behind the work reads `displayName` from here.
export const workspacesQuery = queryOptions({
  queryKey: ["workspaces"],
  queryFn: () => getWorkspaces(),
  staleTime: 30_000,
});

export function useWorkspace() {
  const { user } = useAuth();
  const { account } = useAccount();
  const query = useQuery(workspacesQuery);

  const workspaces = query.data?.workspaces || [];
  const workspace = workspaces.find((item) => item.is_current) || workspaces[0] || null;
  const members = query.data?.members || [];
  const organization = (workspace?.type || account?.type) === "organization";

  // Files, documents and chats read this, so the lists a page loads belong to the
  // workspace the menu is showing.
  useEffect(() => {
    setActiveWorkspaceId(workspace?.id);
  }, [workspace?.id]);

  // An organization is named by its workspace; a person is named by their own
  // name, so a personal workspace never turns into a company.
  const displayName =
    (organization ? workspace?.name || account?.company_name : account?.full_name || workspace?.name) ||
    user?.full_name ||
    user?.email?.split("@")[0] ||
    "Your workspace";

  const saveLogo = async (file) => {
    if (!workspace) throw new Error("Your workspace isn't ready yet.");
    const logo_url = file ? await uploadWorkspaceLogo(file) : "";
    await updateWorkspace({ data: { id: workspace.id, logo_url } });
    await query.refetch();
    return logo_url;
  };

  return {
    loading: query.isPending,
    error: query.error,
    workspace,
    workspaces,
    members,
    organization,
    displayName,
    logoUrl: workspace?.logo_url || null,
    refresh: () => query.refetch(),
    saveLogo,
  };
}

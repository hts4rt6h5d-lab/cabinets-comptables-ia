import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUserMock = vi.fn();
const createClientMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("@/lib/dal", () => ({ requireUser: () => requireUserMock() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClientMock() }));
vi.mock("next/cache", () => ({ revalidatePath: (path: string) => revalidatePathMock(path) }));

const { addChecklistItem, deleteChecklistItem, toggleChecklistItem, updateChecklistItem } = await import("./checklist");

const CURRENT_USER = { profile: { id: "user-a", organizationId: "org-a" } };

function projectsBuilder(project: { id: string; organization_id: string } | null) {
  return { select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: project }) }) }) };
}

beforeEach(() => {
  requireUserMock.mockReset().mockResolvedValue(CURRENT_USER);
  createClientMock.mockReset();
  revalidatePathMock.mockClear();
});

describe("addChecklistItem", () => {
  it("creates a new item scoped to the project's organization", async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") return projectsBuilder({ id: "proj-1", organization_id: "org-a" });
        if (table === "checklist_items") return { insert: insertMock };
        throw new Error(`unexpected table ${table}`);
      },
    });

    await addChecklistItem("proj-1", "  Fournir la certification RGE  ");

    expect(insertMock).toHaveBeenCalledWith({
      organization_id: "org-a",
      project_id: "proj-1",
      label: "Fournir la certification RGE",
      created_by: "user-a",
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/dossiers/proj-1/rapport");
  });

  it("never inserts a blank action", async () => {
    const insertMock = vi.fn();
    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "checklist_items") return { insert: insertMock };
        throw new Error(`unexpected table ${table}`);
      },
    });

    await addChecklistItem("proj-1", "   ");

    expect(insertMock).not.toHaveBeenCalled();
    expect(requireUserMock).not.toHaveBeenCalled();
  });

  it("throws rather than silently succeeding when the project isn't visible to the caller", async () => {
    createClientMock.mockResolvedValue({ from: () => projectsBuilder(null) });

    await expect(addChecklistItem("someone-elses-project", "Action")).rejects.toThrow("project_not_found");
  });
});

describe("toggleChecklistItem", () => {
  it("stamps checked_by/checked_at when checking, and clears them when unchecking", async () => {
    const eqChain = { eq: vi.fn() };
    eqChain.eq.mockReturnValue(eqChain);
    const updateMock = vi.fn().mockReturnValue(eqChain);

    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") return projectsBuilder({ id: "proj-1", organization_id: "org-a" });
        if (table === "checklist_items") return { update: updateMock };
        throw new Error(`unexpected table ${table}`);
      },
    });

    await toggleChecklistItem("proj-1", "item-1", true);

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ is_checked: true, checked_by: "user-a" }),
    );

    updateMock.mockClear();
    await toggleChecklistItem("proj-1", "item-1", false);
    expect(updateMock).toHaveBeenCalledWith({ is_checked: false, checked_by: null, checked_at: null });
  });
});

describe("updateChecklistItem / deleteChecklistItem", () => {
  it("scopes the update to both the item id and the project id", async () => {
    const eqSecond = vi.fn().mockResolvedValue({ error: null });
    const eqFirst = vi.fn().mockReturnValue({ eq: eqSecond });
    const updateMock = vi.fn().mockReturnValue({ eq: eqFirst });

    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") return projectsBuilder({ id: "proj-1", organization_id: "org-a" });
        if (table === "checklist_items") return { update: updateMock };
        throw new Error(`unexpected table ${table}`);
      },
    });

    await updateChecklistItem("proj-1", "item-1", "Nouveau libellé");

    expect(updateMock).toHaveBeenCalledWith({ label: "Nouveau libellé" });
    expect(eqFirst).toHaveBeenCalledWith("id", "item-1");
    expect(eqSecond).toHaveBeenCalledWith("project_id", "proj-1");
  });

  it("scopes the delete to both the item id and the project id", async () => {
    const eqSecond = vi.fn().mockResolvedValue({ error: null });
    const eqFirst = vi.fn().mockReturnValue({ eq: eqSecond });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqFirst });

    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") return projectsBuilder({ id: "proj-1", organization_id: "org-a" });
        if (table === "checklist_items") return { delete: deleteMock };
        throw new Error(`unexpected table ${table}`);
      },
    });

    await deleteChecklistItem("proj-1", "item-1");

    expect(eqFirst).toHaveBeenCalledWith("id", "item-1");
    expect(eqSecond).toHaveBeenCalledWith("project_id", "proj-1");
  });
});

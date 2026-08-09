import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUserMock = vi.fn();
const createClientMock = vi.fn();
const redirectMock = vi.fn((path: string) => {
  throw new Error(`REDIRECT:${path}`);
});
const revalidatePathMock = vi.fn();

vi.mock("@/lib/dal", () => ({ requireUser: () => requireUserMock() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClientMock() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => redirectMock(path) }));
vi.mock("next/cache", () => ({ revalidatePath: (path: string) => revalidatePathMock(path) }));

const { deleteDocument, deleteProject } = await import("./deletion");

const CURRENT_USER = { profile: { id: "user-a", organizationId: "org-a" } };

beforeEach(() => {
  requireUserMock.mockReset().mockResolvedValue(CURRENT_USER);
  createClientMock.mockReset();
  redirectMock.mockClear();
  revalidatePathMock.mockClear();
});

describe("deleteDocument", () => {
  it("removes the storage object, deletes the row, and logs an audit event", async () => {
    const removeMock = vi.fn().mockResolvedValue({ error: null });
    const deleteEqMock = vi.fn().mockResolvedValue({ error: null });
    const auditInsertMock = vi.fn().mockResolvedValue({ error: null });

    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "documents") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  single: () =>
                    Promise.resolve({
                      data: { id: "doc-1", organization_id: "org-a", storage_path: "org-a/proj-1/doc-1_a.pdf" },
                    }),
                }),
              }),
            }),
            delete: () => ({ eq: deleteEqMock }),
          };
        }
        if (table === "audit_events") {
          return { insert: auditInsertMock };
        }
        throw new Error(`unexpected table ${table}`);
      },
      storage: { from: () => ({ remove: removeMock }) },
    });

    const result = await deleteDocument("proj-1", "doc-1");

    expect(result).toEqual({ message: "success" });
    expect(removeMock).toHaveBeenCalledWith(["org-a/proj-1/doc-1_a.pdf"]);
    expect(deleteEqMock).toHaveBeenCalledWith("id", "doc-1");
    expect(auditInsertMock).toHaveBeenCalledWith(
      expect.objectContaining({ event_type: "document_deleted", organization_id: "org-a", target_id: "doc-1" }),
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/dossiers/proj-1");
  });

  it("never touches storage when the document doesn't belong to the caller's project (RLS-scoped lookup returns nothing)", async () => {
    const removeMock = vi.fn();
    createClientMock.mockResolvedValue({
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null }) }) }) }),
      }),
      storage: { from: () => ({ remove: removeMock }) },
    });

    const result = await deleteDocument("proj-1", "someone-elses-doc");

    expect(result).toEqual({ message: "Document introuvable." });
    expect(removeMock).not.toHaveBeenCalled();
  });
});

describe("deleteProject", () => {
  it("removes every document's storage object before deleting the project, and redirects to the dossier list", async () => {
    const removeMock = vi.fn().mockResolvedValue({ error: null });
    const projectDeleteEqMock = vi.fn().mockResolvedValue({ error: null });
    const auditInsertMock = vi.fn().mockResolvedValue({ error: null });

    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") {
          return {
            select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: { id: "proj-1", organization_id: "org-a" } }) }) }),
            delete: () => ({ eq: projectDeleteEqMock }),
          };
        }
        if (table === "documents") {
          return {
            select: () => ({
              eq: () =>
                Promise.resolve({
                  data: [{ storage_path: "org-a/proj-1/doc-1_a.pdf" }, { storage_path: "org-a/proj-1/doc-2_b.pdf" }],
                }),
            }),
          };
        }
        if (table === "audit_events") {
          return { insert: auditInsertMock };
        }
        throw new Error(`unexpected table ${table}`);
      },
      storage: { from: () => ({ remove: removeMock }) },
    });

    await expect(deleteProject("proj-1")).rejects.toThrow("REDIRECT:/dossiers");

    expect(removeMock).toHaveBeenCalledWith(["org-a/proj-1/doc-1_a.pdf", "org-a/proj-1/doc-2_b.pdf"]);
    expect(projectDeleteEqMock).toHaveBeenCalledWith("id", "proj-1");
    expect(auditInsertMock).toHaveBeenCalledWith(expect.objectContaining({ event_type: "project_deleted", target_id: "proj-1" }));
  });

  it("redirects without deleting anything when the project isn't visible to the caller (wrong org)", async () => {
    const removeMock = vi.fn();
    createClientMock.mockResolvedValue({
      from: (table: string) => {
        if (table === "projects") {
          return { select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null }) }) }) };
        }
        throw new Error(`unexpected table ${table}`);
      },
      storage: { from: () => ({ remove: removeMock }) },
    });

    await expect(deleteProject("someone-elses-project")).rejects.toThrow("REDIRECT:/dossiers");
    expect(removeMock).not.toHaveBeenCalled();
  });
});

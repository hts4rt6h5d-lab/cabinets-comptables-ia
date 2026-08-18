/**
 * Hand-written subset of the generated Supabase types, covering only the
 * tables the app code touches so far (organizations, profiles). Extend this
 * file as later steps (projects, documents, analyses, ...) land — or replace
 * it wholesale with `supabase gen types typescript` once a live project
 * (local or hosted) is reachable from wherever this runs.
 *
 * Shaped to match what @supabase/postgrest-js's GenericSchema/GenericTable
 * expect (Row/Insert/Update/Relationships per table, Tables/Views/Functions
 * per schema) so the query builder infers real row types instead of `never`.
 */
export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          siret: string | null;
          document_retention_months: number;
          monthly_analysis_quota: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          siret?: string | null;
          document_retention_months?: number;
          monthly_analysis_quota?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          organization_id: string;
          first_name: string;
          last_name: string;
          job_title: string;
          email: string;
          role: "owner" | "admin" | "member";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          organization_id: string;
          first_name?: string;
          last_name?: string;
          job_title?: string;
          email: string;
          role?: "owner" | "admin" | "member";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          client_name: string;
          document_family: string | null;
          document_type: string | null;
          status: PipelineStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          client_name?: string;
          document_family?: string | null;
          document_type?: string | null;
          status?: PipelineStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "projects_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          file_name: string;
          storage_path: string;
          mime_type: string;
          byte_size: number;
          checksum: string | null;
          page_count: number | null;
          doc_type: string | null;
          status: DocumentStatus;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          file_name: string;
          storage_path: string;
          mime_type: string;
          byte_size: number;
          checksum?: string | null;
          page_count?: number | null;
          doc_type?: string | null;
          status?: DocumentStatus;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["documents"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "documents_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      document_pages: {
        Row: {
          id: string;
          organization_id: string;
          document_id: string;
          page_number: number;
          raw_text: string;
          char_count: number;
          requires_ocr: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          document_id: string;
          page_number: number;
          raw_text?: string;
          char_count?: number;
          requires_ocr?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["document_pages"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "document_pages_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      analyses: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          status: PipelineStatus;
          pages_total: number;
          pages_processed: number;
          error_message: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          status?: PipelineStatus;
          pages_total?: number;
          pages_processed?: number;
          error_message?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["analyses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "analyses_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      analysis_sections: {
        Row: {
          id: string;
          organization_id: string;
          analysis_id: string;
          section_type: AnalysisSectionType;
          status: PipelineStatus;
          attempt_count: number;
          raw_output: Json | null;
          error_message: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          analysis_id: string;
          section_type: AnalysisSectionType;
          status?: PipelineStatus;
          attempt_count?: number;
          raw_output?: Json | null;
          error_message?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["analysis_sections"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "analysis_sections_analysis_id_fkey";
            columns: ["analysis_id"];
            isOneToOne: false;
            referencedRelation: "analyses";
            referencedColumns: ["id"];
          },
        ];
      };
      alerts: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          level: AlertLevel;
          title: string;
          explanation: string;
          consequence: string | null;
          recommended_action: string | null;
          confidence: ConfidenceLevel;
          source_document_id: string | null;
          source_page: number | null;
          source_section: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          level: AlertLevel;
          title: string;
          explanation: string;
          consequence?: string | null;
          recommended_action?: string | null;
          confidence?: ConfidenceLevel;
          source_document_id?: string | null;
          source_page?: number | null;
          source_section?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["alerts"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "alerts_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      deadlines: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          title: string;
          event_at: string;
          note: string | null;
          confidence: ConfidenceLevel;
          source_document_id: string | null;
          source_page: number | null;
          added_to_calendar: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          title: string;
          event_at: string;
          note?: string | null;
          confidence?: ConfidenceLevel;
          source_document_id?: string | null;
          source_page?: number | null;
          added_to_calendar?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["deadlines"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "deadlines_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      requirements: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          category: string;
          importance: RequirementImportance;
          description: string;
          confidence: ConfidenceLevel;
          source_document_id: string | null;
          source_page: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          category: string;
          importance?: RequirementImportance;
          description: string;
          confidence?: ConfidenceLevel;
          source_document_id?: string | null;
          source_page?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["requirements"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "requirements_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      checklist_items: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          label: string;
          source_document_id: string | null;
          source_page: number | null;
          is_checked: boolean;
          checked_by: string | null;
          checked_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          label: string;
          source_document_id?: string | null;
          source_page?: number | null;
          is_checked?: boolean;
          checked_by?: string | null;
          checked_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["checklist_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "checklist_items_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_items: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          label: string;
          value_text: string | null;
          confidence: ConfidenceLevel;
          source_document_id: string | null;
          source_page: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          label: string;
          value_text?: string | null;
          confidence?: ConfidenceLevel;
          source_document_id?: string | null;
          source_page?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["financial_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "financial_items_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      scoring_criteria: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          analysis_id: string | null;
          label: string;
          weight_percent: number;
          note: string | null;
          source_document_id: string | null;
          source_page: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          analysis_id?: string | null;
          label: string;
          weight_percent: number;
          note?: string | null;
          source_document_id?: string | null;
          source_page?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["scoring_criteria"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "scoring_criteria_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["conversations"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "conversations_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          organization_id: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          confidence: ConfidenceLevel | null;
          source_document_id: string | null;
          source_page: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          confidence?: ConfidenceLevel | null;
          source_document_id?: string | null;
          source_page?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_events: {
        Row: {
          id: string;
          organization_id: string;
          actor_id: string | null;
          event_type: string;
          target_table: string | null;
          target_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          actor_id?: string | null;
          event_type: string;
          target_table?: string | null;
          target_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_events"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "audit_events_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      rate_limit_events: {
        Row: {
          id: string;
          organization_id: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          action: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["rate_limit_events"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "rate_limit_events_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type ConfidenceLevel = "confirmed" | "to_verify" | "not_found";
export type AlertLevel = "critical" | "important" | "information";
export type RequirementImportance = "essential" | "important" | "standard";
export type AnalysisSectionType =
  | "classification"
  | "summary"
  | "obligations"
  | "deadlines"
  | "risks"
  | "technical_requirements"
  | "financial"
  | "scoring"
  | "checklist"
  | "qa_index";

export type PipelineStatus =
  | "uploaded"
  | "queued"
  | "processing"
  | "extracting"
  | "analyzing"
  | "consolidating"
  | "completed"
  | "partial_failure"
  | "failed";

export type DocumentStatus =
  | "uploaded"
  | "validated"
  | "extracting"
  | "extracted"
  | "ocr_required"
  | "failed";

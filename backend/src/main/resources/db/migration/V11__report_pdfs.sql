-- Reports are PDFs uploaded by the lab team (ADMIN/OPS now, eMedics later). The PDF is the official report;
-- result values in report_parameter are optional extras that power the in-app results view.

ALTER TABLE lab_report
    ADD COLUMN file_key    varchar(200),                  -- storage key, e.g. BK7Q2M4X/RP4K9T2M-x8k2.pdf
    ADD COLUMN file_name   varchar(200),                  -- name of the uploaded file, for the lab team
    ADD COLUMN file_size   bigint CHECK (file_size > 0),
    ADD COLUMN uploaded_by uuid REFERENCES app_user (id) ON DELETE SET NULL,   -- NULL = system (dev simulator)
    ADD COLUMN uploaded_at timestamptz,
    ALTER COLUMN doctor DROP NOT NULL;                    -- the signature is on the PDF

ALTER TABLE lab_report
    ADD CONSTRAINT ck_lab_report_published_has_pdf CHECK (status = 'draft' OR file_key IS NOT NULL);

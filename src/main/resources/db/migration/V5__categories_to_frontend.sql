-- Browse categories (body systems, health conditions, audience tiles) are display content owned by the
-- frontend: frontend/src/app/core/config/categories.ts. The database keeps only the tag slugs on
-- catalog_item, and these CHECK constraints stop unknown tags from being stored.
-- Adding a category = add it to categories.ts AND replace the matching constraint in a new migration.

DROP TABLE audience_tile;
DROP TABLE body_system;
DROP TABLE health_condition;

ALTER TABLE catalog_item
    ADD CONSTRAINT ck_catalog_item_systems
        CHECK (systems <@ ARRAY['blood', 'heart', 'kidney', 'liver', 'thyroid', 'hormones', 'nutrition', 'bone', 'immunity', 'diabetes', 'gut', 'cancer']::text[]),
    ADD CONSTRAINT ck_catalog_item_conditions
        CHECK (conditions <@ ARRAY['diabetes', 'fever', 'thyroid-disorder', 'pcod', 'hypertension', 'fatigue', 'joint-pain', 'allergy']::text[]),
    ADD CONSTRAINT ck_catalog_item_audience
        CHECK (audience <@ ARRAY['women', 'men', 'seniors', 'kids']::text[]);

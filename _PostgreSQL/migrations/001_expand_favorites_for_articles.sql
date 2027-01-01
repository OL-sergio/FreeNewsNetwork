ALTER TABLE favorites
	ALTER COLUMN name_type TYPE VARCHAR(200),
	ALTER COLUMN author TYPE VARCHAR(255),
	ALTER COLUMN publhished TYPE VARCHAR(100);

ALTER TABLE favorites_content
	ALTER COLUMN title TYPE VARCHAR(1000),
	ALTER COLUMN description TYPE VARCHAR(10000),
	ALTER COLUMN content_post TYPE VARCHAR(12000);

ALTER TABLE favorites_content
	ADD COLUMN IF NOT EXISTS content_is_excerpt BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE favorites_url
	ALTER COLUMN url TYPE TEXT,
	ALTER COLUMN url_to_image TYPE TEXT;

CREATE INDEX IF NOT EXISTS favorites_user_id_favorites_id_idx
	ON favorites(user_id, favorites_id DESC);

CREATE INDEX IF NOT EXISTS favorites_url_url_idx
	ON favorites_url(url);

DROP INDEX IF EXISTS favorites_user_id_idx;


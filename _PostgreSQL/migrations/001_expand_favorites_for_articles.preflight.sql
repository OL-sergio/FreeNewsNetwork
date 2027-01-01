DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM favorites WHERE length(name_type) > 200
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites.name_type contains values longer than 200 characters';
	END IF;

	IF EXISTS (
		SELECT 1 FROM favorites WHERE length(author) > 255
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites.author contains values longer than 255 characters';
	END IF;

	IF EXISTS (
		SELECT 1 FROM favorites WHERE length(publhished) > 100
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites.publhished contains values longer than 100 characters';
	END IF;

	IF EXISTS (
		SELECT 1 FROM favorites_content WHERE length(title) > 1000
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites_content.title contains values longer than 1000 characters';
	END IF;

	IF EXISTS (
		SELECT 1 FROM favorites_content WHERE length(description) > 10000
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites_content.description contains values longer than 10000 characters';
	END IF;

	IF EXISTS (
		SELECT 1 FROM favorites_content WHERE length(content_post) > 12000
	) THEN
		RAISE EXCEPTION 'Preflight failed: favorites_content.content_post contains values longer than 12000 characters';
	END IF;
END
$$;

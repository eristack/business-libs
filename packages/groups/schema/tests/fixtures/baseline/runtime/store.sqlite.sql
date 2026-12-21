CREATE TABLE `backseat_documents` (
	`collection` text NOT NULL,
	`doc_id` text NOT NULL,
	`payload` text NOT NULL,
	PRIMARY KEY(`collection`, `doc_id`)
);

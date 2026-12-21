CREATE TABLE "app_demo_documents" (
	"collection" text NOT NULL,
	"doc_id" text NOT NULL,
	"payload" text NOT NULL,
	CONSTRAINT "app_demo_documents_collection_doc_id_pk" PRIMARY KEY("collection","doc_id")
);

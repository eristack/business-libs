CREATE TABLE "backseat_documents" (
	"collection" text NOT NULL,
	"doc_id" text NOT NULL,
	"payload" text NOT NULL,
	CONSTRAINT "backseat_documents_collection_doc_id_pk" PRIMARY KEY("collection","doc_id")
);

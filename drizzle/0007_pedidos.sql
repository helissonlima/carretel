CREATE TABLE `pedido` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cliente` text NOT NULL,
	`descricao` text,
	`preco_cobrado_cents` integer,
	`status` text DEFAULT 'aberto' NOT NULL,
	`observacoes` text,
	`criado_em` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`entregue_em` integer
);
--> statement-breakpoint
ALTER TABLE `impressao` ADD `pedido_id` integer REFERENCES pedido(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `impressao_pedido_id_idx` ON `impressao` (`pedido_id`);
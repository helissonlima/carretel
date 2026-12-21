ALTER TABLE `config` ADD `margem_pct` real DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE `config` ADD `taxa_venda_pct` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `config` ADD `imposto_pct` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `config` ADD `valor_hora_cents` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `impressao` ADD `unidades` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `impressao` ADD `acabamento_min` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `impressao` ADD `custo_mao_de_obra_cents` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `impressao` ADD `custo_insumos_cents` integer DEFAULT 0 NOT NULL;
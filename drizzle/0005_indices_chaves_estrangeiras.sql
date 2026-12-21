CREATE INDEX `afericao_rolo_id_data_em_idx` ON `afericao` (`rolo_id`,`data_em`);--> statement-breakpoint
CREATE INDEX `impressao_rolo_id_idx` ON `impressao` (`rolo_id`);--> statement-breakpoint
CREATE INDEX `impressao_impressora_id_idx` ON `impressao` (`impressora_id`);--> statement-breakpoint
CREATE INDEX `impressao_inicio_em_idx` ON `impressao` (`inicio_em`);--> statement-breakpoint
CREATE INDEX `manutencao_impressora_id_idx` ON `manutencao` (`impressora_id`);
CREATE TABLE `live_guide_offset` (
	`scope` varchar(16) NOT NULL,
	`key` varchar(255) NOT NULL,
	`minutes` int NOT NULL,
	`updatedAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `live_guide_offset_scope_key_pk` PRIMARY KEY(`scope`,`key`)
);

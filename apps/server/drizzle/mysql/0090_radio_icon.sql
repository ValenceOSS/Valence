CREATE TABLE `radio_icon` (
	`stationKey` varchar(255) NOT NULL,
	`ownerId` varchar(255) NOT NULL,
	`url` mediumtext,
	`pictureName` varchar(255),
	`setAt` datetime(3) NOT NULL DEFAULT (current_timestamp(3)),
	CONSTRAINT `radio_icon_stationKey_ownerId_pk` PRIMARY KEY(`stationKey`,`ownerId`)
);

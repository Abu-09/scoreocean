-- RedefineIndex
CREATE UNIQUE INDEX `users_phone_unique` ON `users`(`phone`);
DROP INDEX `users_phone_key` ON `users`;

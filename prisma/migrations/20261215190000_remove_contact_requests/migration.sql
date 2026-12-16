DELETE FROM "Consent" WHERE "purpose" = 'CONTACT_REQUEST';
DELETE FROM "RolePermission"
WHERE "permissionId" IN (
  SELECT "id" FROM "Permission" WHERE "key" IN ('contacts.view', 'contacts.update')
);
DELETE FROM "Permission" WHERE "key" IN ('contacts.view', 'contacts.update');
DROP TABLE "ContactRequest";

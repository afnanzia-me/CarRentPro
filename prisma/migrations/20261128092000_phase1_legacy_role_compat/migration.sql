SET NOCOUNT ON;
-- Preserve existing senior-admin access while User.roleId remains the single authorization source.
INSERT dbo.RolePermissions(roleId,permissionId)
SELECT r.id,p.id FROM dbo.Roles r CROSS JOIN dbo.Permissions p
WHERE r.name IN('Car Owner','Head of Department')
AND NOT EXISTS(SELECT 1 FROM dbo.RolePermissions rp WHERE rp.roleId=r.id AND rp.permissionId=p.id);

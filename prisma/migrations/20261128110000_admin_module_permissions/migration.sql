SET NOCOUNT ON;
INSERT dbo.RolePermissions(roleId,permissionId)
SELECT r.id,p.id FROM dbo.Roles r CROSS JOIN dbo.Permissions p
WHERE r.name='Manager' AND p.name='admin_manage'
AND NOT EXISTS(SELECT 1 FROM dbo.RolePermissions rp WHERE rp.roleId=r.id AND rp.permissionId=p.id);

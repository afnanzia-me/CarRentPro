import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from './prisma'
import bcrypt from 'bcryptjs'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text'     },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null

        try {
          const user = await prisma.user.findUnique({
            where:   { username: credentials.username },
            include: { role: { include: { permissions: { include: { permission: true } } } }, employee: { include: { branch: true } }, Customers: true },
          })

          if (!user || !user.isActive) return null

          const valid = await bcrypt.compare(credentials.password, user.password)
          if (!valid) return null

          await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

          return {
            id:         String(user.id),
            name:       user.employee?.fullName || user.Customers?.fullName || user.username,
            email:      user.email,
            role:       user.role.name,
            roleId:     user.roleId,
            employeeId: user.employee?.id,
            branchId:   user.employee?.branchId,
            branchName: user.employee?.branch?.name,
            customerId: user.customerId,
            permissions: user.role.permissions.map(p => p.permission.name),
          }
        } catch (error) {
          console.error('Authentication failed', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role       = (user as any).role
        token.roleId     = (user as any).roleId
        token.employeeId = (user as any).employeeId
        token.branchId   = (user as any).branchId
        token.branchName = (user as any).branchName
        token.customerId = (user as any).customerId
        token.permissions = (user as any).permissions
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id         = token.sub
        ;(session.user as any).role      = token.role
        ;(session.user as any).roleId    = token.roleId
        ;(session.user as any).employeeId = token.employeeId
        ;(session.user as any).branchId  = token.branchId
        ;(session.user as any).branchName = token.branchName
        ;(session.user as any).customerId = token.customerId
        ;(session.user as any).permissions = token.permissions
      }
      return session
    },
  },
  pages:   { signIn: '/login' },
  session: { strategy: 'jwt' },
  secret:  process.env.NEXTAUTH_SECRET,
}

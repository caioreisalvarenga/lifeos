import bcrypt from 'bcryptjs';
import { HttpError } from '../utils/httpError';
import { signToken } from '../utils/jwt';
import type { IUserRepository } from '../repositories/IUserRepository';
import type { LoginDTO, RegisterDTO } from '../validators/authValidator';

function publicUser(user: { id: string; name: string; email: string; createdAt: Date }) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export interface IAuthService {
  register(input: RegisterDTO): Promise<{ user: ReturnType<typeof publicUser>; token: string }>;
  login(input: LoginDTO): Promise<{ user: ReturnType<typeof publicUser>; token: string }>;
  me(userId: string): Promise<{ user: ReturnType<typeof publicUser> }>;
}

export class AuthService implements IAuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(input: RegisterDTO) {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) throw new HttpError(409, 'Este e-mail já está cadastrado.');
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.userRepository.create({ name: input.name, email: input.email, passwordHash });
    return { user: publicUser(user), token: signToken(user.id) };
  }

  async login(input: LoginDTO) {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new HttpError(401, 'E-mail ou senha incorretos.');
    }
    return { user: publicUser(user), token: signToken(user.id) };
  }

  async me(userId: string) {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new HttpError(404, 'Usuário não encontrado.');
    return { user: publicUser(user) };
  }
}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  create(dto: CreateCategoryDto) {
    const category = this.categoryRepository.create(dto);
    return this.categoryRepository.save(category);
  }

  findAll() {
    return this.categoryRepository.find();
  }
  async findOne(id: number) {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`Category dengan ID ${id} tidak ditemukan`);
    }
    return category;
  }

  async remove(id: number): Promise<void> {
    try {
      const result = await this.categoryRepository.delete(id);
      if (!result.affected) {
        throw new NotFoundException(`Category dengan ID ${id} tidak ditemukan`);
      }
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === 'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException(
          'Kategori masih dipakai produk. Pindahkan produk ke kategori lain terlebih dahulu.',
        );
      }
      throw error;
    }
  }
}

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'roundRating',
  standalone: true,
  pure: true
})
export class RoundRatingPipe implements PipeTransform {
  transform(value: number | null | undefined): number {
    return Number.isFinite(value) ? Math.round(value as number) : 0;
  }
}

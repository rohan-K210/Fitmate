import { Pipe, PipeTransform } from '@angular/core';
import { FitEvent } from './core/models';

const ACTIVITY_IMAGES: Record<string, string> = {
  'RUN': 'assets/activity-images/run.jpg',
  'WALK': 'assets/activity-images/walk.jpg',
  'CYCLE': 'assets/activity-images/cycle.jpg',
  'FOOTBALL/TURF': 'assets/activity-images/football.jpg',
  'BADMINTON': 'assets/activity-images/badminton.jpg',
  'GYM': 'assets/activity-images/gym.jpg',
  'YOGA': 'assets/activity-images/yoga.jpg',
  'OTHER': 'assets/activity-images/other.jpg'
};

@Pipe({
  name: 'activityImage',
  pure: true
})
export class ActivityImagePipe implements PipeTransform {
  transform(event: FitEvent | null | undefined): string {
    if (!event) {
      return ACTIVITY_IMAGES['OTHER'];
    }
    if (!event?.imageUrl) {
      const activityType = event.activityType ?? this.getActivityTypeFromName(event.activity ?? '');
      return ACTIVITY_IMAGES[activityType] || ACTIVITY_IMAGES['OTHER'];
    }
    return event.imageUrl;
  }

  private getActivityTypeFromName(activity: string): string {
    const mapping: Record<string, string> = {
      'Running': 'RUN',
      'Walking': 'WALK',
      'Cycling': 'CYCLE',
      'Football': 'FOOTBALL/TURF',
      'Badminton': 'BADMINTON',
      'Gym': 'GYM',
      'Yoga': 'YOGA'
    };
    const act = activity.toUpperCase();
    return mapping[act] || 'OTHER';
  }
}
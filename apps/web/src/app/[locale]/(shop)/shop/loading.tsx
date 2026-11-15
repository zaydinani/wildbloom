import { Container } from '@/components/layout';
import { Skeleton } from '@/components/ui';
import styles from './loading.module.scss';

/** Placeholder while the shop's products load. Mock data is instant; a database won't be. */
export default function ShopLoading() {
  return (
    <Container size="xl">
      <div className={styles.shopLoading} aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} variant="rect" height="18rem" />
        ))}
      </div>
    </Container>
  );
}

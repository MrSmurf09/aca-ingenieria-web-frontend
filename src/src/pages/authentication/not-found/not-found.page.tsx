// Assets
import { SharedIcons } from '@assets/index';

// Styles
import './not-found.page.scss';

export const NotFoundPage = () => {
  return (
    <div className="not-found__container">
      <div>
        <img alt="icon_not_found" src={SharedIcons.icon_not_found} className="not-found__img" />
        <span className="not-found__text">Page Not Found</span>
      </div>
    </div>
  );
};

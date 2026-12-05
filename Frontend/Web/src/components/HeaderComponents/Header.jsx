import LeftComponent from "./LeftComponent.jsx";
import RightComponent from "./RightComponent.jsx";
import GlobalSearch from "./GlobalSearch.jsx";
import CategoryNav from "./CategoryNav.jsx";
import MobileBottomNav from "./MobileBottomNav.jsx";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaPlus } from "react-icons/fa";

const STATIC_TOP_LEVEL_ROUTES = new Set([
    "", "about", "cart", "change-password", "checkout", "contact", "email-verification-sent",
    "forgot-password", "messages", "my-ads", "network-error", "notifications", "orders",
    "payment", "product", "products", "profile", "register", "resend-email-verification",
    "safety", "sell", "settings", "sign-in", "update-profile", "verify-email",
]);

const Header = () => {
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
    const { pathname } = useLocation();
    const segments = pathname.split("/").filter(Boolean);
    const isProductsPage = pathname === "/products";
    const isCategoryBrowsePage =
        (segments.length === 1 || segments.length === 2) &&
        !STATIC_TOP_LEVEL_ROUTES.has(segments[0]);
    const hideGlobalSearch = isProductsPage || isCategoryBrowsePage;

    return (
        <>
            <header className="fixed top-0 z-50 w-full bg-brand shadow-md">
                <div className="hidden items-center justify-between border-b border-white/10 px-4 py-1 text-[11px] text-white/70 md:flex lg:px-8">
                    <span className="font-semibold tracking-wide">Sell faster , Buy smarter</span>
                    <div className="flex items-center gap-4">
                        <Link to="/about" className="hover:text-white">About us</Link>
                        <Link to="/safety" className="hover:text-white">Safety tips</Link>
                        <Link to="/contact" className="hover:text-white">Help &amp; Support</Link>
                        <span className="font-semibold text-white/90">EN</span>
                    </div>
                </div>

                <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 lg:gap-5 lg:px-8">
                    <LeftComponent />

                    {!hideGlobalSearch ? (
                        <div className="hidden min-w-0 flex-1 md:block">
                            <GlobalSearch />
                        </div>
                    ) : null}

                    <div className="ml-auto flex items-center gap-2 md:ml-0">
                        <Link
                            to={isAuthenticated ? "/sell" : "/sign-in"}
                            className="hidden items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:flex"
                        >
                            <FaPlus size={13} aria-hidden="true" />
                            Post Ad
                        </Link>
                        <RightComponent />
                    </div>
                </div>

                {!hideGlobalSearch ? (
                    <div className="px-4 pb-2.5 md:hidden">
                        <GlobalSearch compact />
                    </div>
                ) : null}

                <div className="hidden md:block">
                    <CategoryNav />
                </div>
            </header>

            <MobileBottomNav />
        </>
    );
};

export default Header;

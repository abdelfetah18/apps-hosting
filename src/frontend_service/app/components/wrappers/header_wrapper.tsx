import { Link, Outlet, useNavigate, useOutletContext } from "react-router";
import type { Route } from "./+types/header_wrapper";
import { DEFAULT_PROFILE_PICTURE } from "~/consts";
import Iconify from "../Iconify";
import { FocusRegion } from "../focus_region";
import { useFocusManager } from "../focus_manager";
import { signOut } from "~/services/auth_service";
import { LogOut, Settings, User } from "lucide-react";
import { getPublicMediaUrl } from "~/helpers/utils";

export default function HeaderWrapper({ params }: Route.ComponentProps) {
    const navigate = useNavigate();
    const userSession: UserSession = useOutletContext();
    const { activeRegion, setActiveRegion } = useFocusManager();
    const modelId = "user-profile";
    const isOpen = activeRegion == modelId;

    const signOutHandler = async (): Promise<void> => {
        const result = await signOut();
        localStorage.removeItem("token");
        if (result.isFailure()) {
            alert(result.error);
        } else {
            navigate("/sign_in");
        }
    }

    return (
        <div className="w-full h-screen overflow-auto flex flex-col items-center">
            <div className="w-full flex items-center justify-between px-8 py-4 border-b border-gray-300">
                <div className="flex items-center gap-4">
                    <Link to="/" className="flex items-center gap-2">
                        <img src="/logo.png" className="h-8" />
                        <div className="font-bold text-xl">Apps Hosting</div>
                    </Link>
                    <div className="flex items-center gap-1">
                        <Link to={`/projects/${params.project_id}`} className="text-xs text-gray-700 underline">{params.project_id}</Link>
                        <div>{"/"}</div>
                        <div className="text-xs text-gray-700 underline">{params.app_id}</div>
                    </div>
                </div>
                <div className="relative flex flex-row items-center gap-2">
                    <div className="text-right">
                        <p className="text-sm font-medium text-foreground">{userSession.user.username}</p>
                        <p className="text-xs text-muted-foreground">{userSession.user.email}</p>
                    </div>
                    <img src={userSession.user?.profile_image_key ? getPublicMediaUrl(userSession.user.profile_image_key) : DEFAULT_PROFILE_PICTURE} className="size-10 object-cover rounded-full cursor-pointer" onClick={() => { isOpen ? setActiveRegion("") : setActiveRegion(modelId) }} data-focus-region />
                    <FocusRegion id={modelId} className="absolute w-54 top-full my-2 right-0 border border-gray-300 shadow-2xl bg-white flex flex-col rounded-lg">
                        <div className="px-3 py-2 text-sm font-medium">My Account</div>
                        <div className="w-full h-px bg-border"></div>
                        <div className="flex flex-col">
                            <Link to={"/user/settings"}
                                className="w-full flex items-center gap-2 text-sm text-foreground px-3 py-2 cursor-pointer hover:underline">
                                <Settings className="w-4 h-4" />
                                <span>Settings</span>
                            </Link>
                        </div>
                        <div className="w-full h-px bg-border"></div>
                        <div onClick={signOutHandler} className="w-full flex items-center gap-2 text-sm px-3 py-2 cursor-pointer hover:underline ">
                            <LogOut className="w-4 h-4" />
                            <div className="font-medium">Sign Out</div>
                        </div>
                    </FocusRegion>
                </div>
            </div>
            <div className="w-full h-full flex flex-col items-center overflow-auto">
                <Outlet context={userSession} />
            </div>
        </div>
    );
}

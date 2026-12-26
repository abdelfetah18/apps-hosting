
import { useFetcher, useOutletContext } from "react-router";
import type { Route } from "./+types/user_settings";
import Spinner from "~/components/spinner";
import Iconify from "~/components/Iconify";
import { DEFAULT_PROFILE_PICTURE } from "~/consts";
import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type MouseEvent
} from "react";
import Input from "~/components/input";
import { updateUserProfile } from "~/services/user_service";
import { getPublicMediaUrl } from "~/helpers/utils";

export async function clientAction({ request }: Route.ClientActionArgs) {
    const formData = await request.formData();

    const updateUserForm: UpdateUserForm = {
        username: formData.get("username")?.toString() || "",
        email: formData.get("email")?.toString() || "",
        profile_image: formData.get("profile_image") as File,
    };

    const errors: Record<string, string> = {};

    if (updateUserForm.username.length === 0) {
        errors.username = "Username is required.";
    }

    if (updateUserForm.email.length === 0) {
        errors.email = "Email is required.";
    }

    if (Object.keys(errors).length > 0) {
        return { success: false, errors };
    }

    const result = await updateUserProfile(updateUserForm);

    if (result.isFailure()) {
        return {
            success: false,
            errors: { apiError: result.error! }
        };
    }

    return {
        success: true,
        user: result.value
    };
}

export default function UserSettings({ }: Route.ComponentProps) {
    const userSession: UserSession = useOutletContext();
    const fetcher = useFetcher();

    const [username, setUsername] = useState(userSession.user.username);
    const [email, setEmail] = useState(userSession.user.email);

    const [profileImage, setProfileImage] = useState(
        userSession.user.profile_image_key
            ? getPublicMediaUrl(userSession.user.profile_image_key)
            : DEFAULT_PROFILE_PICTURE
    );

    const profileImageRef = useRef<HTMLInputElement>(null);

    // Use the latest successfully updated user as the baseline.
    const currentUser =
        fetcher.data?.success
            ? fetcher.data.user
            : userSession.user;

    // Determine whether the form has unsaved changes.
    const isDraft =
        username !== currentUser.username ||
        email !== currentUser.email ||
        (profileImageRef.current?.files.length ?? 0) > 0;

    // Clear the file input after a successful submission.
    useEffect(() => {
        if (
            fetcher.state === "idle" &&
            fetcher.data?.success
        ) {
            if (profileImageRef.current) {
                profileImageRef.current.value = "";
            }

            setProfileImage(
                currentUser.profile_image_key
                    ? getPublicMediaUrl(currentUser.profile_image_key)
                    : DEFAULT_PROFILE_PICTURE
            );
        }
    }, [fetcher.state, fetcher.data]);

    const onSelectProfileImage = (
        ev: ChangeEvent<HTMLInputElement>
    ) => {
        const file = ev.target.files?.[0];

        if (file) {
            setProfileImage(URL.createObjectURL(file));
        }
    };

    const onSelectProfileImageButtonClicked = (
        ev: MouseEvent
    ) => {
        ev.preventDefault();
        profileImageRef.current?.click();
    };

    const onCancel = () => {
        setUsername(currentUser.username);
        setEmail(currentUser.email);

        setProfileImage(
            currentUser.profile_image_key
                ? getPublicMediaUrl(currentUser.profile_image_key)
                : DEFAULT_PROFILE_PICTURE
        );

        if (profileImageRef.current) {
            profileImageRef.current.value = "";
        }
    };

    return (
        <div className="w-full flex flex-col px-16 py-8 overflow-auto">
            <div className="w-full flex flex-col gap-2">
                <div className="flex flex-col gap-8">
                    <div className="flex items-start justify-between">
                        <div className="text-xl text-balance font-semibold hover:underline">
                            User settings
                        </div>
                    </div>

                    <fetcher.Form
                        method="POST"
                        encType="multipart/form-data"
                        className="w-full flex flex-col gap-4"
                    >
                        {/* Username */}
                        <div className="flex">
                            <div className="w-1/3 flex flex-col gap-1 text-black">
                                <div>Username</div>
                                <div className="text-sm text-gray-500">
                                    A unique username for your account.
                                </div>
                            </div>

                            <Input
                                name="username"
                                type="text"
                                placeholder="Username"
                                value={username}
                                onValueChange={setUsername}
                                error={fetcher.data?.errors?.username}
                            />
                        </div>

                        {/* Email */}
                        <div className="flex">
                            <div className="w-1/3 flex flex-col gap-1 text-black">
                                <div>Email</div>
                                <div className="text-sm text-gray-500">
                                    An Email for your account.
                                </div>
                            </div>

                            <Input
                                name="email"
                                type="text"
                                placeholder="Email"
                                value={email}
                                onValueChange={setEmail}
                                error={fetcher.data?.errors?.email}
                            />
                        </div>

                        {/* Profile Image */}
                        <div className="flex">
                            <div className="w-1/3 flex flex-col gap-1 text-black">
                                <div>Profile Image</div>
                                <div className="text-sm text-gray-500">
                                    A Profile picture for your account.
                                </div>
                            </div>

                            <div className="h-fit grow flex flex-col gap-2">
                                <div className="w-20 h-20 rounded-full bg-gray-200 relative">
                                    <input
                                        ref={profileImageRef}
                                        onChange={onSelectProfileImage}
                                        type="file"
                                        name="profile_image"
                                        accept="image/*"
                                        hidden
                                    />

                                    <img
                                        src={profileImage}
                                        alt="user profile picture"
                                        className="w-full h-full object-cover rounded-full select-none"
                                    />

                                    <div
                                        onClick={onSelectProfileImageButtonClicked}
                                        className="absolute bottom-0 right-0 bg-blue-500 hover:bg-blue-600 cursor-pointer rounded-full text-white p-2"
                                    >
                                        <Iconify icon="bxs:camera" size={16} />
                                    </div>
                                </div>

                                <div className="text-red-600 text-xs">
                                    {fetcher.data?.errors?.apiError}
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="w-full flex items-center justify-end">
                            {isDraft && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={onCancel}
                                        disabled={fetcher.state !== "idle"}
                                        className="w-30 cursor-pointer hover:bg-purple-500 active:scale-105 duration-300 select-none border border-purple-700 text-purple-700 text-center rounded-full py-1 font-semibold"
                                    >
                                        Cancel
                                    </button>

                                    {fetcher.state === "idle" ? (
                                        <button
                                            type="submit"
                                            className="w-30 cursor-pointer hover:bg-purple-500 active:scale-105 duration-300 select-none bg-purple-700 text-white text-center rounded-full py-1 font-semibold"
                                        >
                                            Save
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled
                                            className="w-30 flex items-center justify-center cursor-not-allowed select-none py-2"
                                        >
                                            <Spinner />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </fetcher.Form>
                </div>
            </div>
        </div>
    );
}

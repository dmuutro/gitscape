import { NextResponse } from "next/server";
import { getCityData } from "@/lib/city/getCityData";
import { errorResponse } from "@/lib/city/utils";

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ username: string }> },
) {
    const { username } = await params;
    try {
        const data = await getCityData(username);
        return NextResponse.json(data);
    } catch (error) {
        return errorResponse(error);
    }
}

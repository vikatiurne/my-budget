import TravelCost, { ITravelCosts } from "../models/TravelCost";

export interface CalculationInfo {
  title: string;
  total: number;
}

class TravelCostServise {
  getCalculationById = async (
    id: string,
    userId: string
  ): Promise<ITravelCosts | null | undefined> => {
    try {
      const calculation = await TravelCost.findOne({
        _id: id,
        user_id: userId,
      });
      return calculation;
    } catch (error: any) {
      throw error;
    }
  };

  getListCalculation = async (userId: string): Promise<
    CalculationInfo[] | null | undefined
  > => {
    try {
      const calculations = await TravelCost.find({ user_id: userId }).select(
        "title total personal_total travelers"
      );

      return calculations
        .map((item: ITravelCosts) => {
          const personalTotal =
            item.personal_total ??
            (item.travelers && item.travelers > 0
              ? item.total / item.travelers
              : item.total);

          return {
            title: item.title,
            total: Math.round(personalTotal),
          };
        })
        .filter(
          (item): item is CalculationInfo => !!item.title && !!item.total
        );
    } catch (error: any) {
      throw error;
    }
  };

  createTravelCost = async (
    data: ITravelCosts,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      const travelcost = new TravelCost({ ...data, user_id: userId });
      await travelcost.save();
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: any) {
      throw error;
    }
  };

  deleteCalculationById = async (
    id: string,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      await TravelCost.findOneAndDelete({ _id: id, user_id: userId });
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: any) {
      throw error;
    }
  };
}

export default new TravelCostServise();
